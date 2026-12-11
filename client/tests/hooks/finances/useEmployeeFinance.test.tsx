import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import {
  useAddSalaryRevision,
  useDeletePayslip,
  useEmployeeFinance,
  usePublishPayslip,
  useRemoveSalaryRevision,
  useSetIdentityDocument,
  useSetPayrollProfile,
} from "@/hooks/finances/useEmployeeFinance";

const fetchMock = vi.fn();
const respond = (data: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) });
const lastBody = () => JSON.parse(fetchMock.mock.calls.at(-1)![1].body as string) as { query: string; variables: Record<string, unknown> };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { invalidate, wrapper };
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("useEmployeeFinance", () => {
  it("loads one employee's payroll data", async () => {
    const data = { payrollProfile: null, identityDocuments: [], revisions: [], payslips: [] };
    respond({ employeeFinance: data });
    const { wrapper } = setup();
    const { result } = renderHook(() => useEmployeeFinance("e2"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(data);
    expect(lastBody().variables).toEqual({ employeeId: "e2" });
    expect(lastBody().query).toContain("employeeFinance");
  });

  it("does not fetch without an employee id", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useEmployeeFinance(""), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("payroll mutations", () => {
  const cases = [
    ["setPayrollProfile", () => useSetPayrollProfile("e2"), { payCycle: "WEEKLY" }, { setPayrollProfile: { id: "x" } }, { employeeId: "e2", input: { payCycle: "WEEKLY" } }],
    ["setIdentityDocument", () => useSetIdentityDocument("e2"), { slot: "PAN", type: "PAN", number: "N", nameOnDocument: "A" }, { setIdentityDocument: { id: "x" } }, { employeeId: "e2", input: { slot: "PAN", type: "PAN", number: "N", nameOnDocument: "A" } }],
    ["addSalaryRevision", () => useAddSalaryRevision("e2"), { effectiveFrom: "2026-08-09", components: [] }, { addSalaryRevision: { id: "x" } }, { employeeId: "e2", input: { effectiveFrom: "2026-08-09", components: [] } }],
    ["removeSalaryRevision", () => useRemoveSalaryRevision(), "r1", { removeSalaryRevision: true }, { id: "r1" }],
    ["publishPayslip", () => usePublishPayslip("e2"), { year: 2026, month: 11 }, { publishPayslip: { id: "x" } }, { employeeId: "e2", input: { year: 2026, month: 11 } }],
    ["deletePayslip", () => useDeletePayslip(), "p1", { deletePayslip: true }, { id: "p1" }],
  ] as const;

  it.each(cases)("%s sends the right variables and refreshes finance data", async (name, hook, input, response, variables) => {
    respond(response);
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(hook as () => { mutateAsync: (i: unknown) => Promise<unknown> }, { wrapper });
    await act(async () => {
      await result.current.mutateAsync(input);
    });
    expect(lastBody().query).toContain(name);
    expect(lastBody().variables).toEqual(variables);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["finances"] });
  });

  it("surfaces the server's message and does not refresh on failure", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ errors: [{ message: "Invalid PAN" }] }) });
    const { wrapper, invalidate } = setup();
    const { result } = renderHook(() => useSetIdentityDocument("e2"), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ slot: "PAN", type: "PAN", number: "x", nameOnDocument: "A" })).rejects.toThrow("Invalid PAN");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});
