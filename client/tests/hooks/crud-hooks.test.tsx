import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import { useCreateEmployee, useChangeEmployeeRole, useEmployee, useEmployees, useExitEmployee, useUpdateEmployee } from "@/hooks/employees/useEmployees";
import { useCreateTeam, useTeams, useUpdateTeam } from "@/hooks/organization/useTeams";
import { useCreateDepartment, useDepartments, useUpdateDepartment } from "@/hooks/organization/useDepartments";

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
const invalidatedKeys = (spy: ReturnType<typeof setup>["invalidate"]) => spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey[0]);

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("list hooks", () => {
  it.each([
    ["teams", () => useTeams({ search: "a", departmentId: "d1" }), { teams: { total: 1, page: 1, pageSize: 10, items: [] } }],
    ["departments", () => useDepartments({ search: "a" }), { departments: { total: 1, page: 1, pageSize: 10, items: [] } }],
    ["employees", () => useEmployees({ search: "a", status: "ACTIVE" } as never), { employees: { total: 1, page: 1, pageSize: 10, items: [] } }],
  ])("%s sends params and unwraps the page", async (key, hook, data) => {
    respond(data);
    const { wrapper } = setup();
    const { result } = renderHook(hook as () => { isSuccess: boolean; data: unknown }, { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual((data as Record<string, unknown>)[key]);
    expect(lastBody().query).toContain(key);
    expect(lastBody().variables.search).toBe("a");
  });

  it("surfaces server errors", async () => {
    fail("Forbidden");
    const { wrapper } = setup();
    const { result } = renderHook(() => useTeams(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Forbidden");
  });
});

describe("useEmployee", () => {
  it("does not fetch without an id", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useEmployee(""), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches by id and unwraps", async () => {
    respond({ employee: { id: "e1" } });
    const { wrapper } = setup();
    const { result } = renderHook(() => useEmployee("e1"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ id: "e1" }));
    expect(lastBody().variables).toEqual({ id: "e1" });
  });
});

describe("organization mutations", () => {
  it("createTeam sends vars and refreshes the teams list", async () => {
    respond({ createTeam: { id: "t1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useCreateTeam(), { wrapper });
    await act(() => result.current.mutateAsync({ name: "Core", departmentId: "d1" }));
    expect(lastBody().variables).toEqual({ name: "Core", departmentId: "d1" });
    expect(invalidatedKeys(invalidate)).toEqual(["teams"]);
  });

  it("updateTeam also refreshes employees, who show their team", async () => {
    respond({ updateTeam: { id: "t1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useUpdateTeam(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "t1", name: "Core", departmentId: "d1" }));
    expect(invalidatedKeys(invalidate)).toEqual(expect.arrayContaining(["teams", "employees"]));
  });

  it("department mutations refresh the departments list", async () => {
    respond({ createDepartment: { id: "d1" }, updateDepartment: { id: "d1" } });
    const { wrapper, invalidate } = setup();
    const create = renderHook(() => useCreateDepartment(), { wrapper });
    const update = renderHook(() => useUpdateDepartment(), { wrapper });
    await act(() => create.result.current.mutateAsync({ name: "Eng" }));
    await act(() => update.result.current.mutateAsync({ id: "d1", name: "Eng 2" }));
    expect(invalidatedKeys(invalidate)).toEqual(["departments", "departments"]);
  });

  it("does not refresh lists when the mutation fails", async () => {
    fail("Name already exists");
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useCreateTeam(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ name: "Core", departmentId: "d1" })).rejects.toThrow("Name already exists");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe("employee mutations", () => {
  it("createEmployee wraps the input and refreshes the list", async () => {
    respond({ createEmployee: { id: "e1", employeeCode: "E-1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useCreateEmployee(), { wrapper });
    const input = { firstName: "A" } as never;
    await act(() => result.current.mutateAsync(input));
    expect(lastBody().variables).toEqual({ input });
    expect(invalidatedKeys(invalidate)).toEqual(["employees", "directory"]);
  });

  it("updateEmployee sends id and input, then refreshes detail and list", async () => {
    respond({ updateEmployee: { id: "e1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useUpdateEmployee("e1"), { wrapper });
    await act(() => result.current.mutateAsync({ firstName: "B", managerId: "m2" } as never));
    expect(lastBody().variables).toEqual({ id: "e1", input: { firstName: "B", managerId: "m2" } });
    expect(invalidatedKeys(invalidate)).toEqual(["employee", "employees", "directory"]);
  });

  it("exitEmployee sends the exit date", async () => {
    respond({ exitEmployee: { id: "e1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useExitEmployee("e1"), { wrapper });
    await act(() => result.current.mutateAsync("2026-10-01"));
    expect(lastBody().variables).toEqual({ id: "e1", exitedAt: "2026-10-01" });
    expect(invalidatedKeys(invalidate)).toEqual(["employee", "employees", "directory"]);
  });

  it("changeEmployeeRole sends the role", async () => {
    respond({ changeEmployeeRole: { id: "e1" } });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useChangeEmployeeRole("e1"), { wrapper });
    await act(() => result.current.mutateAsync("HR"));
    expect(lastBody().variables).toEqual({ id: "e1", role: "HR" });
    expect(invalidatedKeys(invalidate)).toEqual(["employee", "employees", "directory"]);
  });
});
