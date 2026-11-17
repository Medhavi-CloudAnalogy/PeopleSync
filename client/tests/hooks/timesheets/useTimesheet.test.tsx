import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import { useEmployeeTimesheet, useReviewTimesheet, useTeamTimesheets } from "@/hooks/timesheets/useTimesheet";

// The real gqlRequest runs here; only the network is stubbed.
const fetchMock = vi.fn();

const respond = (body: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });
const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body as string) as { query: string; variables: unknown };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("useTeamTimesheets", () => {
  it("sends the filters and unwraps the page", async () => {
    const page = { total: 1, page: 1, pageSize: 20, items: [] };
    respond({ data: { teamTimesheets: page } });
    const { wrapper } = setup();
    const vars = { weekStart: "2026-10-05", page: 1, pageSize: 20, search: "med" };
    const { result } = renderHook(() => useTeamTimesheets(vars), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(page);
    expect(sentBody().query).toContain("teamTimesheets");
    expect(sentBody().variables).toEqual(vars);
  });

  it("surfaces server errors", async () => {
    respond({ errors: [{ message: "Forbidden" }] });
    const { wrapper } = setup();
    const { result } = renderHook(() => useTeamTimesheets({ weekStart: "2026-10-05" }), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Forbidden");
  });
});

describe("useEmployeeTimesheet", () => {
  it("does not fetch without an employee id", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useEmployeeTimesheet(undefined, "2026-10-05"), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("useReviewTimesheet", () => {
  const vars = { employeeId: "e1", weekStart: "2026-10-05", taskId: "t1", approve: true };

  it("invalidates timesheet queries after a successful review", async () => {
    respond({ data: { reviewTimesheet: 2 } });
    const { client, wrapper } = setup();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useReviewTimesheet(), { wrapper });

    await act(() => result.current.mutateAsync(vars));
    expect(sentBody().query).toContain("reviewTimesheet");
    expect(sentBody().variables).toEqual(vars);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["timesheet"] });
  });

  it("does not invalidate when the review fails", async () => {
    respond({ errors: [{ message: "Already reviewed" }] });
    const { client, wrapper } = setup();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useReviewTimesheet(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ ...vars, approve: false, note: "no" })).rejects.toThrow(
        "Already reviewed",
      );
    });
    expect(spy).not.toHaveBeenCalled();
  });
});
