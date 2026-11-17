import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import { useAuditLogs } from "@/hooks/audit/useAuditLogs";
import { useAssignShift, useCreateShift, useSetDefaultShift, useSetShiftActive, useShifts, useUpdateShift } from "@/hooks/attendance/useShifts";
import { useDashboardStats } from "@/hooks/dashboard/useDashboardStats";
import { useSetBankAccount } from "@/hooks/employees/useBankAccount";
import { useAddEmergencyContact, useRemoveEmergencyContact } from "@/hooks/employees/useEmergencyContacts";
import { useCreateDesignation, useDesignations, useUpdateDesignation } from "@/hooks/organization/useDesignations";
import { useCreateLocation, useLocations, useUpdateLocation } from "@/hooks/organization/useLocations";
import {
  useAllocatedProjects,
  useCreateProject,
  useCreateProjectTask,
  useProject,
  useProjects,
  useRemoveProjectMember,
  useSetProjectMember,
  useSetProjectStatus,
  useSetProjectTaskActive,
  useUpdateProject,
  useUpdateProjectTask,
} from "@/hooks/projects/useProjects";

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
const keys = (spy: ReturnType<typeof setup>["invalidate"]) => spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const page = { total: 0, page: 1, pageSize: 10, items: [] };

describe("simple query hooks", () => {
  it.each([
    ["auditLogs", () => useAuditLogs({ entity: "Employee", search: "role" }), { auditLogs: page }, { entity: "Employee", search: "role" }],
    ["designations", () => useDesignations({ search: "dev" }), { designations: page }, { search: "dev" }],
    ["locations", () => useLocations({ search: "pune" }), { locations: page }, { search: "pune" }],
    ["projects", () => useProjects({ status: "ACTIVE" }), { projects: page }, { status: "ACTIVE" }],
  ])("%s sends params and unwraps the page", async (field, hook, data, vars) => {
    respond(data);
    const { wrapper } = setup();
    const { result } = renderHook(hook as () => { isSuccess: boolean; data: unknown }, { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(page);
    expect(lastBody().query).toContain(field);
    expect(lastBody().variables).toEqual(vars);
  });

  it("dashboard stats unwrap", async () => {
    respond({ dashboardStats: { totalEmployees: 10 } });
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardStats(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ totalEmployees: 10 }));
  });

  it("dashboard surfaces errors", async () => {
    fail("Forbidden");
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardStats(), { wrapper });
    await waitFor(() => expect(result.current.error?.message).toBe("Forbidden"));
  });

  it("shifts can be disabled for non-HR roles", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useShifts(false), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shifts unwrap the list", async () => {
    respond({ shifts: [{ id: "s1" }] });
    const { wrapper } = setup();
    const { result } = renderHook(() => useShifts(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ id: "s1" }]));
  });

  it("project detail waits for an id and unwraps", async () => {
    const { wrapper } = setup();
    const idle = renderHook(() => useProject(undefined), { wrapper });
    expect(idle.result.current.fetchStatus).toBe("idle");

    respond({ project: { id: "p1" } });
    const active = renderHook(() => useProject("p1"), { wrapper });
    await waitFor(() => expect(active.result.current.data).toEqual({ id: "p1" }));
    expect(lastBody().variables).toEqual({ id: "p1" });
  });

  it("allocated projects send the search", async () => {
    respond({ myAllocatedProjects: [{ id: "p1" }] });
    const { wrapper } = setup();
    const { result } = renderHook(() => useAllocatedProjects("apollo"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ id: "p1" }]));
    expect(lastBody().variables).toEqual({ search: "apollo" });
  });
});

describe("organization mutations", () => {
  it.each([
    ["designation create", () => useCreateDesignation(), { name: "Dev" }, ["designations"]],
    ["designation update", () => useUpdateDesignation(), { id: "1", name: "Dev" }, ["designations"]],
    ["location create", () => useCreateLocation(), { name: "Pune" }, ["locations"]],
    ["location update", () => useUpdateLocation(), { id: "1", name: "Pune" }, ["locations"]],
  ])("%s refreshes its list", async (_n, hook, vars, expected) => {
    respond({ any: { id: "1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(hook as () => { mutateAsync: (v: unknown) => Promise<unknown> }, { wrapper });
    await act(() => result.current.mutateAsync(vars));
    expect(keys(invalidate)).toEqual([expected]);
  });
});

describe("shift mutations", () => {
  it("create, update, default and active all refresh shifts and return the shift", async () => {
    const { wrapper, invalidate } = setup();

    respond({ createShift: { id: "s1" } });
    const create = renderHook(() => useCreateShift(), { wrapper });
    await act(async () => {
      expect(await create.result.current.mutateAsync({ input: { name: "Day" } as never })).toEqual({ id: "s1" });
    });

    respond({ updateShift: { id: "s1" } });
    const update = renderHook(() => useUpdateShift(), { wrapper });
    await act(() => update.result.current.mutateAsync({ id: "s1", input: {} as never }));

    respond({ setDefaultShift: { id: "s1" } });
    const def = renderHook(() => useSetDefaultShift(), { wrapper });
    await act(() => def.result.current.mutateAsync({ id: "s1" }));

    respond({ setShiftActive: { id: "s1" } });
    const active = renderHook(() => useSetShiftActive(), { wrapper });
    await act(() => active.result.current.mutateAsync({ id: "s1", isActive: false }));
    expect(lastBody().variables).toEqual({ id: "s1", isActive: false });

    expect(keys(invalidate)).toEqual([["shifts"], ["shifts"], ["shifts"], ["shifts"]]);
  });

  it("assignShift refreshes shifts and that employee, and allows null for the default shift", async () => {
    respond({ assignShift: true });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useAssignShift(), { wrapper });
    await act(() => result.current.mutateAsync({ employeeId: "e1", shiftId: null }));
    expect(lastBody().variables).toEqual({ employeeId: "e1", shiftId: null });
    expect(keys(invalidate)).toEqual([["shifts"], ["employee", "e1"]]);
  });
});

describe("employee detail mutations", () => {
  it("bank account sends the employee id and refreshes that employee", async () => {
    respond({ setBankAccount: { id: "b1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useSetBankAccount("e1"), { wrapper });
    const input = { accountHolder: "A", bankName: "B", ifsc: "X", accountNumber: "1" };
    await act(() => result.current.mutateAsync(input));
    expect(lastBody().variables).toEqual({ employeeId: "e1", input });
    expect(keys(invalidate)).toEqual([["employee", "e1"]]);
  });

  it("emergency contacts add and remove refresh that employee", async () => {
    const { wrapper, invalidate } = setup();
    respond({ addEmergencyContact: { id: "c1" } });
    const add = renderHook(() => useAddEmergencyContact("e1"), { wrapper });
    const input = { name: "N", relationship: "Mother", phone: "1" };
    await act(() => add.result.current.mutateAsync(input));
    expect(lastBody().variables).toEqual({ employeeId: "e1", input });

    respond({ removeEmergencyContact: true });
    const remove = renderHook(() => useRemoveEmergencyContact("e1"), { wrapper });
    await act(() => remove.result.current.mutateAsync("c1"));
    expect(lastBody().variables).toEqual({ id: "c1" });
    expect(keys(invalidate)).toEqual([["employee", "e1"], ["employee", "e1"]]);
  });

  it("does not refresh when saving fails", async () => {
    fail("Invalid IFSC");
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useSetBankAccount("e1"), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({} as never)).rejects.toThrow("Invalid IFSC");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe("project mutations", () => {
  it.each([
    ["create", () => useCreateProject(), { input: { name: "Apollo" } }],
    ["update", () => useUpdateProject(), { id: "p1", input: { name: "Apollo" } }],
    ["status", () => useSetProjectStatus(), { id: "p1", status: "CLOSED" }],
    ["member add", () => useSetProjectMember(), { projectId: "p1", employeeId: "e1", role: "MANAGER" }],
    ["member remove", () => useRemoveProjectMember(), { projectId: "p1", employeeId: "e1" }],
    ["task create", () => useCreateProjectTask(), { projectId: "p1", input: { name: "Dev" } }],
    ["task update", () => useUpdateProjectTask(), { id: "t1", input: { name: "Dev" } }],
    ["task active", () => useSetProjectTaskActive(), { id: "t1", isActive: false }],
  ])("%s sends its variables and refreshes all project queries", async (_n, hook, vars) => {
    respond({ any: { id: "1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(hook as () => { mutateAsync: (v: unknown) => Promise<unknown> }, { wrapper });
    await act(() => result.current.mutateAsync(vars));
    expect(lastBody().variables).toEqual(vars);
    expect(keys(invalidate)).toEqual([["projects"]]);
  });
});
