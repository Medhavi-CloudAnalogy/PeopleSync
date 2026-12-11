import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import { useMyFinanceSummary, useMyPayslipYears, useMyPayslips, useMySalary } from "@/hooks/finances/useFinances";
import { salaryFixture, summaryFixture } from "../../app/my-finances/fixtures";

const fetchMock = vi.fn();
const respond = (data: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) });
const lastBody = () => JSON.parse(fetchMock.mock.calls.at(-1)![1].body as string) as { query: string; variables?: Record<string, unknown> };

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("finance hooks", () => {
  it("useMyFinanceSummary unwraps myFinanceSummary", async () => {
    respond({ myFinanceSummary: summaryFixture });
    const { result } = renderHook(() => useMyFinanceSummary(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(summaryFixture);
    expect(lastBody().query).toContain("myFinanceSummary");
    expect(lastBody().query).toContain("maskedNumber");
  });

  it("useMySalary unwraps mySalary", async () => {
    respond({ mySalary: salaryFixture });
    const { result } = renderHook(() => useMySalary(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(salaryFixture);
    expect(lastBody().query).toContain("mySalary");
  });

  it("useMyPayslipYears unwraps the list of years", async () => {
    respond({ myPayslipYears: [2026, 2025] });
    const { result } = renderHook(() => useMyPayslipYears(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([2026, 2025]);
  });

  it("useMyPayslips sends the year and unwraps the payslips", async () => {
    respond({ myPayslips: [{ id: "p1" }] });
    const { result } = renderHook(() => useMyPayslips(2026), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ id: "p1" }]);
    expect(lastBody().variables).toEqual({ year: 2026 });
    expect(lastBody().query).toContain("myPayslips");
  });

  it("useMyPayslips waits until a year is known", () => {
    const { result } = renderHook(() => useMyPayslips(undefined), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("surfaces a GraphQL error message", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ errors: [{ message: "No employee profile is linked to this account" }] }) });
    const { result } = renderHook(() => useMySalary(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toMatch(/no employee profile/i);
  });
});
