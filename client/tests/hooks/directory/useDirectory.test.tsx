import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import {
  useEmployeeDirectory,
  useInfiniteEmployeeDirectory,
  useOrgChildren,
  useOrgRoots,
  type DirectoryEmployee,
} from "@/hooks/directory/useDirectory";

const fetchMock = vi.fn();
const respond = (data: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ data }) });
const sentBody = () =>
  JSON.parse(fetchMock.mock.calls[0][1].body as string) as { query: string; variables?: unknown };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper };
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const person = (id: string): DirectoryEmployee => ({
  id,
  employeeCode: `EMP-${id}`,
  firstName: "Asha",
  lastName: "Rao",
  fullName: "Asha Rao",
  workEmail: "asha@example.com",
  phone: null,
  designation: "Lead",
  department: "Engineering",
  team: null,
  businessUnit: null,
  costCentre: null,
  location: "Remote",
  employmentType: "FULL_TIME",
  status: "ACTIVE",
  joinedAt: "2024-01-02",
  manager: null,
  secondaryManager: null,
  reportsCount: 0,
});

describe("directory hooks", () => {
  it("sends directory filters and unwraps the page", async () => {
    const page = { items: [], total: 0, page: 2, pageSize: 10 };
    respond({ employeeDirectory: page });
    const filters = { page: 2, pageSize: 10, search: "Asha" };
    const { result } = renderHook(() => useEmployeeDirectory(filters), { wrapper: setup().wrapper });

    await waitFor(() => expect(result.current.data).toEqual(page));
    expect(sentBody().variables).toEqual(filters);
    expect(sentBody().query).toContain("employeeDirectory");
  });

  it("loads the next directory page and stops at the reported total", async () => {
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const { variables } = JSON.parse(init.body as string) as { variables: { page: number; pageSize: number } };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: { employeeDirectory: { items: [], total: 3, page: variables.page, pageSize: variables.pageSize } },
        }),
      };
    });
    const { result } = renderHook(() => useInfiniteEmployeeDirectory({ search: "Asha" }, 2), { wrapper: setup().wrapper });

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(1));
    expect(result.current.hasNextPage).toBe(true);

    await result.current.fetchNextPage();

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(result.current.hasNextPage).toBe(false);
    expect(fetchMock.mock.calls.map((call) =>
      (JSON.parse(call[1].body as string) as { variables: { page: number } }).variables.page,
    )).toEqual([1, 2]);
  });

  it("returns root nodes with their selected first-level children", async () => {
    const roots = [
      {
        employee: person("root"),
        reportsCount: 1,
        children: [{ employee: person("child"), reportsCount: 0 }],
      },
    ];
    respond({ orgTree: roots });
    const { result } = renderHook(() => useOrgRoots(), { wrapper: setup().wrapper });

    await waitFor(() => expect(result.current.data).toEqual(roots));
    expect(sentBody().query).toContain("orgTree(");
    expect(sentBody().query).toContain("depth: 1");
    expect(sentBody().variables).toEqual({});
  });

  it("fetches one node's children by root id", async () => {
    const children = [{ employee: person("child"), reportsCount: 0 }];
    respond({ orgTree: [{ children }] });
    const { result } = renderHook(() => useOrgChildren("root", true), { wrapper: setup().wrapper });

    await waitFor(() => expect(result.current.data).toEqual(children));
    expect(sentBody().variables).toEqual({ rootId: "root" });
  });
});
