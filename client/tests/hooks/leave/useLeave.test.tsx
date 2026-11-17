import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import {
  useAdjustLeaveBalance,
  useAllocateLeaveBalances,
  useApplyLeave,
  useCancelLeave,
  useCreateLeaveType,
  useEmployeeLeaveBalances,
  useLeaveCalendar,
  useLeaveQueue,
  useLeaveTypes,
  useMyLeaveBalances,
  useMyLeaveRequests,
  useOnLeaveToday,
  usePendingApprovalsCount,
  usePendingLeaveApprovals,
  useReviewLeave,
  useUpdateLeaveType,
} from "@/hooks/leave/useLeave";

const fetchMock = vi.fn();
const respond = (data: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) });
const fail = (message: string) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ errors: [{ message }] }) });
const lastBody = () => JSON.parse(fetchMock.mock.calls.at(-1)![1].body as string) as { query: string; variables: Record<string, unknown> };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { invalidate, wrapper };
}
const keys = (spy: ReturnType<typeof setup>["invalidate"]) => spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey[0]);

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("leave queries", () => {
  const page = { total: 0, page: 1, pageSize: 10, items: [] };

  it.each([
    ["myLeaveRequests", () => useMyLeaveRequests({ status: "PENDING" } as never), { myLeaveRequests: page }, "myLeaveRequests"],
    ["pendingLeaveApprovals", () => usePendingLeaveApprovals({ search: "a" }), { pendingLeaveApprovals: page }, "pendingLeaveApprovals"],
    ["leaveQueue", () => useLeaveQueue({ page: 2 }), { leaveQueue: page }, "leaveQueue"],
  ])("%s unwraps the page and sends params", async (_n, hook, data, field) => {
    respond(data);
    const { wrapper } = setup();
    const { result } = renderHook(hook as () => { isSuccess: boolean; data: unknown }, { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual((data as Record<string, unknown>)[field]);
    expect(lastBody().query).toContain(field);
  });

  it("leaveTypes passes includeInactive", async () => {
    respond({ leaveTypes: [{ id: "lt1" }] });
    const { wrapper } = setup();
    const { result } = renderHook(() => useLeaveTypes(true), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ id: "lt1" }]));
    expect(lastBody().variables).toEqual({ includeInactive: true });
  });

  it("myLeaveBalances sends the year", async () => {
    respond({ myLeaveBalances: [] });
    const { wrapper } = setup();
    const { result } = renderHook(() => useMyLeaveBalances(2026), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastBody().variables).toEqual({ year: 2026 });
  });

  it("employeeLeaveBalances waits for an employee id", async () => {
    respond({ employeeLeaveBalances: [] });
    const { wrapper } = setup();
    const idle = renderHook(() => useEmployeeLeaveBalances(undefined), { wrapper });
    expect(idle.result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();

    const active = renderHook(() => useEmployeeLeaveBalances("e1", 2026), { wrapper });
    await waitFor(() => expect(active.result.current.isSuccess).toBe(true));
    expect(lastBody().variables).toEqual({ employeeId: "e1", year: 2026 });
  });

  it("leaveCalendar sends the range and scope", async () => {
    respond({ leaveCalendar: [] });
    const { wrapper } = setup();
    const vars = { from: "2026-10-01", to: "2026-10-31", scope: "TEAM" } as never;
    const { result } = renderHook(() => useLeaveCalendar(vars), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastBody().variables).toEqual(vars);
  });

  it("onLeaveToday and the pending count unwrap their fields", async () => {
    const { wrapper } = setup();
    respond({ onLeaveToday: [{ leaveType: "Sick" }] });
    const today = renderHook(() => useOnLeaveToday(), { wrapper });
    await waitFor(() => expect(today.result.current.data).toEqual([{ leaveType: "Sick" }]));

    respond({ pendingApprovalsCount: 4 });
    const count = renderHook(() => usePendingApprovalsCount(), { wrapper });
    await waitFor(() => expect(count.result.current.data).toBe(4));
  });

  it("surfaces server errors", async () => {
    fail("Forbidden");
    const { wrapper } = setup();
    const { result } = renderHook(() => useLeaveQueue(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Forbidden");
  });
});

describe("leave mutations", () => {
  it("applyLeave sends the input and refreshes requests, balances, approvals, calendar and dashboard", async () => {
    respond({ applyLeave: { id: "r1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useApplyLeave(), { wrapper });
    const input = { leaveTypeId: "lt1", fromDate: "2026-10-27", toDate: "2026-10-27" } as never;
    await act(() => result.current.mutateAsync(input));

    expect(lastBody().variables).toEqual({ input });
    expect(keys(invalidate)).toEqual(
      expect.arrayContaining(["leave", "dashboardStats", "leave-requests", "leave-balances", "leave-approvals", "leave-calendar"]),
    );
  });

  it("applyLeave refreshes nothing when the server rejects it", async () => {
    fail("Insufficient leave balance");
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useApplyLeave(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({} as never)).rejects.toThrow("Insufficient leave balance");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("cancelLeave sends the id and reason", async () => {
    respond({ cancelLeave: { id: "r1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useCancelLeave(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "r1", reason: "Plans changed" }));
    expect(lastBody().variables).toEqual({ id: "r1", reason: "Plans changed" });
    expect(keys(invalidate)).toEqual(expect.arrayContaining(["leave-requests", "leave-balances"]));
  });

  it("reviewLeave sends the decision and refreshes approvals", async () => {
    respond({ reviewLeave: { id: "r1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useReviewLeave(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "r1", decision: "REJECTED", note: "Busy week" } as never));
    expect(lastBody().variables).toEqual({ id: "r1", decision: "REJECTED", note: "Busy week" });
    expect(keys(invalidate)).toEqual(expect.arrayContaining(["leave-approvals", "leave-requests", "leave-balances"]));
  });

  it("leave type mutations refresh the types and the balances built on them", async () => {
    respond({ createLeaveType: { id: "lt1" }, updateLeaveType: { id: "lt1" } });
    const { wrapper, invalidate } = setup();
    const create = renderHook(() => useCreateLeaveType(), { wrapper });
    await act(() => create.result.current.mutateAsync({ name: "Sick" } as never));
    expect(keys(invalidate)).toEqual(expect.arrayContaining(["leave-types", "leave-balances"]));

    invalidate.mockClear();
    const update = renderHook(() => useUpdateLeaveType(), { wrapper });
    await act(() => update.result.current.mutateAsync({ id: "lt1", input: { name: "Sick 2" } }));
    expect(lastBody().variables).toEqual({ id: "lt1", input: { name: "Sick 2" } });
    expect(keys(invalidate)).toEqual(expect.arrayContaining(["leave-types", "leave-requests", "leave-calendar"]));
  });

  it("adjustLeaveBalance and allocateLeaveBalances refresh balances", async () => {
    const { wrapper, invalidate } = setup();
    respond({ adjustLeaveBalance: { id: "b1" } });
    const adjust = renderHook(() => useAdjustLeaveBalance(), { wrapper });
    const input = { employeeId: "e1", leaveTypeId: "lt1", year: 2026, days: 2, reason: "Carry over" };
    await act(() => adjust.result.current.mutateAsync(input));
    expect(lastBody().variables).toEqual({ input });

    respond({ allocateLeaveBalances: 12 });
    const allocate = renderHook(() => useAllocateLeaveBalances(), { wrapper });
    await act(async () => {
      expect(await allocate.result.current.mutateAsync(2026)).toBe(12);
    });
    expect(lastBody().variables).toEqual({ year: 2026 });
    expect(keys(invalidate)).toContain("leave-balances");
  });
});
