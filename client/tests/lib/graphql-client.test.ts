import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const firebase = vi.hoisted(() => ({
  auth: {
    currentUser: null as null | { getIdToken: () => Promise<string> },
    authStateReady: vi.fn(async () => undefined),
  },
}));
vi.mock("@/lib/firebase", () => firebase);

import { GraphQLRequestError, gqlRequest } from "@/lib/graphql-client";

const fetchMock = vi.fn();
const init = () => fetchMock.mock.calls[0][1] as { method: string; headers: Record<string, string>; body: string };

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  firebase.auth.currentUser = null;
  firebase.auth.authStateReady.mockReset().mockResolvedValue(undefined);
  fetchMock.mockReset().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data: { ok: true } }),
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("gqlRequest", () => {
  it("posts the query and variables as JSON to the configured URL", async () => {
    await gqlRequest("query Q { a }", { x: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe("http://test/graphql");
    expect(init().method).toBe("POST");
    expect(init().headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init().body)).toEqual({ query: "query Q { a }", variables: { x: 1 } });
  });

  it("returns only the data payload", async () => {
    await expect(gqlRequest("query Q { a }")).resolves.toEqual({ ok: true });
  });

  it("sends no Authorization header when signed out", async () => {
    await gqlRequest("query Q { a }");
    expect(init().headers).not.toHaveProperty("Authorization");
  });

  it("sends a bearer token when signed in", async () => {
    firebase.auth.currentUser = { getIdToken: async () => "tok-123" };
    await gqlRequest("query Q { a }");
    expect(init().headers.Authorization).toContain("tok-123");
  });

  it("waits for Firebase to restore the saved user before getting a token", async () => {
    firebase.auth.authStateReady.mockImplementationOnce(async () => {
      firebase.auth.currentUser = { getIdToken: async () => "restored-token" };
    });

    await gqlRequest("query Q { a }");

    expect(init().headers.Authorization).toBe("Bearer restored-token");
  });

  it("preserves the first GraphQL error code and HTTP status", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        errors: [
          { message: "Forbidden", extensions: { code: "FORBIDDEN" } },
          { message: "other" },
        ],
      }),
    });
    const error = await gqlRequest("query Q { a }").catch((err: unknown) => err);

    expect(error).toBeInstanceOf(GraphQLRequestError);
    expect(error).toMatchObject({ message: "Forbidden", code: "FORBIDDEN", status: 200 });
  });

  it("reports non-JSON HTTP failures without exposing a JSON parse error", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    });

    await expect(gqlRequest("query Q { a }")).rejects.toMatchObject({
      name: "GraphQLRequestError",
      message: "Server returned 502",
      status: 502,
    });
  });

  it("reports non-OK JSON responses when no GraphQL error is provided", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: "Internal Server Error" }),
    });

    await expect(gqlRequest("query Q { a }")).rejects.toMatchObject({
      name: "GraphQLRequestError",
      message: "Request failed (500)",
      status: 500,
    });
  });

  it("accepts typed document objects by calling toString", async () => {
    await gqlRequest({ toString: () => "query Typed { b }" } as never);
    expect(JSON.parse(init().body).query).toBe("query Typed { b }");
  });

  it("propagates network failures", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    await expect(gqlRequest("query Q { a }")).rejects.toThrow("offline");
  });
});
