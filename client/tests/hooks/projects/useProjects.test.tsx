import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({ auth: { currentUser: null, authStateReady: async () => undefined } }));

import {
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

// The real gqlRequest runs here; only the network is stubbed.
const fetchMock = vi.fn();
const respond = (body: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });
const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body as string) as { query: string; variables: unknown };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { spy, wrapper };
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://test/graphql";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("project queries", () => {
  it("useProjects sends filters and unwraps the page", async () => {
    const page = { total: 0, page: 1, pageSize: 10, items: [] };
    respond({ data: { projects: page } });
    const vars = { page: 1, pageSize: 10, search: "apo", status: "ACTIVE" };
    const { result } = renderHook(() => useProjects(vars), { wrapper: setup().wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(page);
    expect(sentBody().variables).toEqual(vars);
  });

  it("useProject is disabled without an id", () => {
    const { result } = renderHook(() => useProject(undefined), { wrapper: setup().wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("useProject surfaces server errors", async () => {
    respond({ errors: [{ message: "Forbidden" }] });
    const { result } = renderHook(() => useProject("p1"), { wrapper: setup().wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe("Forbidden");
  });
});

describe("project mutations", () => {
  const cases = [
    ["useCreateProject", useCreateProject, { input: { name: "Apollo" } }, "createProject"],
    ["useUpdateProject", useUpdateProject, { id: "p1", input: { name: "Apollo 2" } }, "updateProject"],
    ["useSetProjectStatus", useSetProjectStatus, { id: "p1", status: "CLOSED" }, "setProjectStatus"],
    ["useSetProjectMember", useSetProjectMember, { projectId: "p1", employeeId: "e1", role: "MANAGER" }, "setProjectMember"],
    ["useRemoveProjectMember", useRemoveProjectMember, { projectId: "p1", employeeId: "e1" }, "removeProjectMember"],
    ["useCreateProjectTask", useCreateProjectTask, { projectId: "p1", input: { name: "Dev", kind: "BILLABLE" } }, "createProjectTask"],
    ["useUpdateProjectTask", useUpdateProjectTask, { id: "t1", input: { name: "Dev 2" } }, "updateProjectTask"],
    ["useSetProjectTaskActive", useSetProjectTaskActive, { id: "t1", isActive: false }, "setProjectTaskActive"],
  ] as const;

  it.each(cases)("%s sends its variables and refreshes the projects cache", async (_name, hook, vars, field) => {
    respond({ data: { [field]: { id: "p1" } } });
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hook(), { wrapper });

    await result.current.mutateAsync(vars as never);

    expect(sentBody().query).toContain(field);
    expect(sentBody().variables).toEqual(vars);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["projects"] });
  });

  it("does not refresh the cache when the server rejects the change", async () => {
    respond({ errors: [{ message: "A task with this name already exists" }] });
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useCreateProjectTask(), { wrapper });

    await expect(result.current.mutateAsync({ projectId: "p1", input: { name: "Dev" } })).rejects.toThrow("already exists");
    expect(spy).not.toHaveBeenCalled();
  });
});
