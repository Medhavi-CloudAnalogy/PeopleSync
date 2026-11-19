import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import { useAttendanceLog, useClockIn, useClockOut, useMyAttendanceToday, useRemoteToday, useWorkedTime } from "@/hooks/attendance/useAttendance";
import {
  useCancelRegularization,
  useMyRegularizationBalance,
  useMyRegularizations,
  useRegularizationQueue,
  useRequestRegularization,
  useReviewRegularization,
} from "@/hooks/attendance/useRegularization";

const fetchMock = vi.fn();
const respond = (data: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) });
const fail = (message: string) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ errors: [{ message }] }) });
const lastBody = () => JSON.parse(fetchMock.mock.calls.at(-1)![1].body as string) as { query: string; variables: Record<string, unknown> };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, invalidate, wrapper };
}
const keys = (spy: ReturnType<typeof setup>["invalidate"]) => spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("attendance queries", () => {
  it("today returns null when nobody has clocked in", async () => {
    respond({ myAttendanceToday: null });
    const { wrapper } = setup();
    const { result } = renderHook(() => useMyAttendanceToday(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("log sends the filters and unwraps the page", async () => {
    const page = { total: 0, page: 1, pageSize: 10, items: [] };
    respond({ attendance: page });
    const { wrapper } = setup();
    const vars = { from: "2026-10-01", to: "2026-10-31", employeeId: "e1" };
    const { result } = renderHook(() => useAttendanceLog(vars as never), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(page));
    expect(lastBody().variables).toEqual(vars);
  });

  it("remoteToday unwraps the list", async () => {
    respond({ remoteToday: [{ id: "e1" }] });
    const { wrapper } = setup();
    const { result } = renderHook(() => useRemoteToday(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ id: "e1" }]));
  });
});

describe("clocking", () => {
  it("clock in defaults to the office and caches today's record", async () => {
    respond({ clockIn: { id: "a1", openSince: "2026-10-28T04:00:00Z" } });
    const { wrapper, client, invalidate } = setup();
    const { result } = renderHook(() => useClockIn(), { wrapper });
    await act(() => result.current.mutateAsync(undefined));

    expect(lastBody().variables).toEqual({ remote: false });
    expect(client.getQueryData(["attendance", "today"])).toMatchObject({ id: "a1" });
    expect(keys(invalidate)).toEqual(
      expect.arrayContaining([["attendance", "log"], ["attendance", "remoteToday"], ["dashboardStats"]]),
    );
  });

  it("clock in can be remote", async () => {
    respond({ clockIn: { id: "a1" } });
    const { wrapper } = setup();
    const { result } = renderHook(() => useClockIn(), { wrapper });
    await act(() => result.current.mutateAsync({ remote: true }));
    expect(lastBody().variables).toEqual({ remote: true });
  });

  it("clock out replaces today's record", async () => {
    respond({ clockOut: { id: "a1", openSince: null } });
    const { wrapper, client } = setup();
    const { result } = renderHook(() => useClockOut(), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(client.getQueryData(["attendance", "today"])).toMatchObject({ openSince: null });
  });

  it("leaves today's record alone when clocking fails", async () => {
    fail("Already clocked in");
    const { wrapper, client } = setup();
    client.setQueryData(["attendance", "today"], { id: "keep" });
    const { result } = renderHook(() => useClockIn(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(undefined)).rejects.toThrow("Already clocked in");
    });
    expect(client.getQueryData(["attendance", "today"])).toEqual({ id: "keep" });
  });
});

describe("useWorkedTime", () => {
  it("is idle with no record", () => {
    const { result } = renderHook(() => useWorkedTime(null));
    expect(result.current).toMatchObject({ totalSeconds: 0, formatted: "00:00:00", isClockedIn: false });
  });

  it("shows stored minutes when clocked out", () => {
    const { result } = renderHook(() => useWorkedTime({ workMinutes: 90, openSince: null } as never));
    expect(result.current).toMatchObject({ totalSeconds: 5400, formatted: "01:30:00", isClockedIn: false });
  });

  it("ticks every second while clocked in", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-28T10:00:00Z"));
    const { result } = renderHook(() =>
      useWorkedTime({ workMinutes: 60, openSince: "2026-10-28T09:59:30Z" } as never),
    );
    expect(result.current.totalSeconds).toBe(3600 + 30);
    expect(result.current.isClockedIn).toBe(true);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.totalSeconds).toBe(3600 + 35);
  });

  it("never goes negative when the server clock is ahead", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-28T10:00:00Z"));
    const { result } = renderHook(() => useWorkedTime({ workMinutes: 0, openSince: "2026-10-28T10:00:05Z" } as never));
    expect(result.current.totalSeconds).toBe(0);
  });
});

describe("regularization queries", () => {
  const page = { total: 0, page: 1, pageSize: 10, items: [] };

  it("balance, mine and queue unwrap their fields", async () => {
    const { wrapper } = setup();
    respond({ myRegularizationBalance: { limit: 3, used: 1, remaining: 2 } });
    const balance = renderHook(() => useMyRegularizationBalance(), { wrapper });
    await waitFor(() => expect(balance.result.current.data).toEqual({ limit: 3, used: 1, remaining: 2 }));

    respond({ myRegularizations: page });
    const mine = renderHook(() => useMyRegularizations({ status: "PENDING" } as never), { wrapper });
    await waitFor(() => expect(mine.result.current.data).toEqual(page));

    respond({ regularizationQueue: page });
    const queue = renderHook(() => useRegularizationQueue(), { wrapper });
    await waitFor(() => expect(queue.result.current.data).toEqual(page));
  });

  it("does not fetch the queue for non-reviewers", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useRegularizationQueue({}, false), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not fetch the balance when disabled", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useMyRegularizationBalance(false), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
  });
});

describe("regularization mutations", () => {
  it("request refreshes requests and the attendance log", async () => {
    respond({ requestRegularization: { id: "r1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useRequestRegularization(), { wrapper });
    const input = { date: "2026-10-27" } as never;
    await act(() => result.current.mutateAsync(input));
    expect(lastBody().variables).toEqual({ input });
    expect(keys(invalidate)).toEqual(expect.arrayContaining([["regularizations"], ["attendance", "log"]]));
  });

  it("cancel sends the id", async () => {
    respond({ cancelRegularization: { id: "r1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useCancelRegularization(), { wrapper });
    await act(() => result.current.mutateAsync("r1"));
    expect(lastBody().variables).toEqual({ id: "r1" });
    expect(keys(invalidate)).toEqual([["regularizations"]]);
  });

  it("review refreshes attendance and the dashboard, since approval changes the log", async () => {
    respond({ reviewRegularization: { id: "r1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useReviewRegularization(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "r1", approve: false, note: "Not valid" }));
    expect(lastBody().variables).toEqual({ id: "r1", approve: false, note: "Not valid" });
    expect(keys(invalidate)).toEqual(
      expect.arrayContaining([["regularizations"], ["attendance"], ["dashboardStats"]]),
    );
  });

  it("surfaces the server's rejection", async () => {
    fail("A note is required when rejecting");
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useReviewRegularization(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ id: "r1", approve: false })).rejects.toThrow("A note is required");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});
