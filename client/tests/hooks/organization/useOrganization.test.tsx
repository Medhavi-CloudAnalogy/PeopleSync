import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import { exportEmployeeDirectory, useAssignEmployeeOrganization, useOrganizationUnits } from "@/hooks/organization/useOrganization";

const fetchMock = vi.fn();
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const respond = (data: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) });

describe("organization hooks", () => {
  it("lists cost centres with active-state and sort filters", async () => {
    respond({ costCentres: { items: [], total: 0, page: 1, pageSize: 20 } });
    const { result } = renderHook(() => useOrganizationUnits("costCentres", { isActive: false, sort: "name_desc" }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.variables).toEqual({ isActive: false, sort: "name_desc" });
    expect(body.query).toContain("costCentres");
  });

  it("sends assignment effective date and reason", async () => {
    respond({ assignEmployeeOrganization: { id: "e1" } });
    const { result } = renderHook(() => useAssignEmployeeOrganization(), { wrapper });
    await act(() => result.current.mutateAsync({ employeeId: "e1", locationId: "l2", effectiveAt: "2026-11-01", reason: "Transfer" }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.variables.input).toMatchObject({ employeeId: "e1", locationId: "l2", reason: "Transfer" });
  });

  it("exports every directory page, not only the visible page", async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ data: { employeeDirectory: { items: [{ id: "e1" }], total: 2 } } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ data: { employeeDirectory: { items: [{ id: "e2" }], total: 2 } } }) });
    const result = await exportEmployeeDirectory({ search: "Asha" });
    expect(result.map((item) => item.id)).toEqual(["e1", "e2"]);
    const lastBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(lastBody.variables.page).toBe(2);
  });
});
