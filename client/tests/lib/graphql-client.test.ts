import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const firebase = vi.hoisted(() => ({ auth: { currentUser: null as null | { getIdToken: () => Promise<string> } } }));
vi.mock("@/lib/firebase", () => firebase);

import { gqlRequest } from "@/lib/graphql-client";

const fetchMock = vi.fn();
const init = () => fetchMock.mock.calls[0][1] as { method: string; headers: Record<string, string>; body: string };

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  firebase.auth.currentUser = null;
  fetchMock.mockReset().mockResolvedValue({ json: async () => ({ data: { ok: true } }) });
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

  it("throws the first GraphQL error message", async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ errors: [{ message: "Forbidden" }, { message: "other" }] }) });
    await expect(gqlRequest("query Q { a }")).rejects.toThrow("Forbidden");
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
