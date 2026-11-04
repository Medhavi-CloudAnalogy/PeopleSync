import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));

const me = vi.hoisted(() => ({ role: "HR" }));
vi.mock("@/hooks/auth/useMe", () => ({ useMe: () => ({ data: { role: me.role } }) }));

const hooks = vi.hoisted(() => ({
  useProjects: vi.fn(),
  useProject: vi.fn(),
  useSetProjectStatus: vi.fn(),
  useSetProjectMember: vi.fn(),
  useRemoveProjectMember: vi.fn(),
  useSetProjectTaskActive: vi.fn(),
  useCreateProject: vi.fn(),
  useUpdateProject: vi.fn(),
  useCreateProjectTask: vi.fn(),
  useUpdateProjectTask: vi.fn(),
}));
vi.mock("@/hooks/projects/useProjects", () => hooks);

const employees = vi.hoisted(() => ({ useEmployees: vi.fn() }));
vi.mock("@/hooks/employees/useEmployees", () => employees);
vi.mock("@/components/common/Pagination", () => ({ default: () => null }));

import ProjectDetailClient from "@/components/projects/ProjectDetailClient";
import ProjectsClient from "@/components/projects/ProjectsClient";

const person = (id: string, first: string) => ({ id, employeeCode: `E-${id}`, firstName: first, lastName: "Rao" });
const project = {
  id: "p1", code: "APO", name: "Apollo", clientName: "Acme", status: "ACTIVE",
  startsOn: "2026-01-01", endsOn: null,
  createdAt: "2026-01-01T10:00:00.000Z", updatedAt: "2026-01-02T10:00:00.000Z", createdBy: "hr@x.io", updatedBy: "ravi@x.io",
    members: [    { id: "m1", role: "MANAGER", employee: person("e1", "Asha") },
    { id: "m2", role: "MEMBER", employee: person("e2", "Ravi") },
  ],
  tasks: [
    { id: "t1", code: "APO-1", name: "Development", kind: "BILLABLE", isActive: true },
    { id: "t2", code: "APO-2", name: "Old task", kind: "LEARNING", isActive: false },
  ],
};

const setStatus = vi.fn();
const setMember = vi.fn();
const removeMember = vi.fn();
const setTaskActive = vi.fn();
const idle = (fn: ReturnType<typeof vi.fn>) => ({ mutateAsync: fn, isPending: false });

beforeEach(() => {
  [setStatus, setMember, removeMember, setTaskActive].forEach((m) => m.mockReset().mockResolvedValue({}));
  Object.values(toast).forEach((m) => m.mockReset());
  push.mockReset();
  me.role = "HR";
  hooks.useSetProjectStatus.mockReturnValue(idle(setStatus));
  hooks.useSetProjectMember.mockReturnValue(idle(setMember));
  hooks.useRemoveProjectMember.mockReturnValue(idle(removeMember));
  hooks.useSetProjectTaskActive.mockReturnValue(idle(setTaskActive));
  hooks.useCreateProject.mockReturnValue(idle(vi.fn()));
  hooks.useUpdateProject.mockReturnValue(idle(vi.fn()));
  hooks.useCreateProjectTask.mockReturnValue(idle(vi.fn()));
  hooks.useUpdateProjectTask.mockReturnValue(idle(vi.fn()));
  employees.useEmployees.mockReturnValue({ data: { items: [person("e3", "Meera")] }, isFetching: false });
});

describe("ProjectsClient", () => {
  const list = (over: Record<string, unknown> = {}) =>
    hooks.useProjects.mockReturnValue({ data: { items: [project], total: 1, page: 1, pageSize: 10 }, isLoading: false, isError: false, refetch: vi.fn(), ...over });

  it("lists projects with managers, counts and a Manage link", async () => {
    list();
    const user = userEvent.setup();
    render(<ProjectsClient />);

    const row = screen.getByRole("row", { name: /Apollo/ });
    expect(within(row).getByText("Asha Rao")).toBeInTheDocument();
    await user.click(within(row).getByRole("button", { name: "Manage" }));
    expect(push).toHaveBeenCalledWith("/projects/p1");
  });

  it("shows Add project to HR but not to a manager", () => {
    list();
    const { unmount } = render(<ProjectsClient />);
    expect(screen.getByRole("button", { name: "Add project" })).toBeInTheDocument();
    unmount();

    me.role = "MANAGER";
    render(<ProjectsClient />);
    expect(screen.queryByRole("button", { name: "Add project" })).not.toBeInTheDocument();
  });

  it("sends the search and status filters to the server", async () => {
    list();
    const user = userEvent.setup();
    render(<ProjectsClient />);

    await user.selectOptions(screen.getByLabelText("Filter by status"), "ON_HOLD");
    await user.type(screen.getByLabelText("Search projects"), "apo");

    expect(hooks.useProjects).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, search: "apo", status: "ON_HOLD" }));
  });

  it("shows empty and error states", async () => {
    list({ data: { items: [], total: 0, page: 1, pageSize: 10 } });
    const { unmount } = render(<ProjectsClient />);
    expect(screen.getByText("No projects found.")).toBeInTheDocument();
    unmount();

    const refetch = vi.fn();
    list({ data: undefined, isError: true, refetch });
    render(<ProjectsClient />);
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalled();
  });
});

describe("ProjectDetailClient", () => {
  const detail = (over: Record<string, unknown> = {}) =>
    hooks.useProject.mockReturnValue({ data: project, isLoading: false, isError: false, error: null, refetch: vi.fn(), ...over });

  it("shows a friendly state when access is forbidden", () => {
    detail({ data: undefined, isError: true, error: new Error("Forbidden") });
    render(<ProjectDetailClient id="p1" />);
    expect(screen.getByText("You don't have access to this project.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to projects/ })).toHaveAttribute("href", "/projects");
  });

  it("shows not found when the project is missing", () => {
    detail({ data: null });
    render(<ProjectDetailClient id="nope" />);
    expect(screen.getByText("Project not found.")).toBeInTheDocument();
  });

  it("shows who created and last updated the project", () => {
    detail();
    render(<ProjectDetailClient id="p1" />);
    expect(screen.getByText("01 Jan 2026 by hr@x.io")).toBeInTheDocument();
    expect(screen.getByText("02 Jan 2026 by ravi@x.io")).toBeInTheDocument();
  });

  it("lets HR change the project status", async () => {
    detail();
    const user = userEvent.setup();
    render(<ProjectDetailClient id="p1" />);

    await user.selectOptions(screen.getByLabelText("Project status"), "CLOSED");

    await waitFor(() => expect(setStatus).toHaveBeenCalledWith({ id: "p1", status: "CLOSED" }));
    expect(toast.success).toHaveBeenCalledWith("Project marked closed.");
  });

  it("hides status and edit controls from a project manager", () => {
    me.role = "MANAGER";
    detail();
    render(<ProjectDetailClient id="p1" />);
    expect(screen.queryByLabelText("Project status")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit project" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add task" })).toBeInTheDocument();
  });

  it("changes a member role and removes a member only after confirming", async () => {
    detail();
    const user = userEvent.setup();
    render(<ProjectDetailClient id="p1" />);

    await user.selectOptions(screen.getByLabelText("Role for Ravi Rao"), "MANAGER");
    await waitFor(() => expect(setMember).toHaveBeenCalledWith({ projectId: "p1", employeeId: "e2", role: "MANAGER" }));

    const row = screen.getByRole("row", { name: /Ravi Rao/ });
    await user.click(within(row).getByRole("button", { name: "Remove" }));
    expect(removeMember).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(removeMember).toHaveBeenCalledWith({ projectId: "p1", employeeId: "e2" }));
  });

  it("adds a searched person as a member and hides people already on the project", async () => {
    employees.useEmployees.mockReturnValue({ data: { items: [person("e1", "Asha"), person("e3", "Meera")] }, isFetching: false });
    detail();
    const user = userEvent.setup();
    render(<ProjectDetailClient id="p1" />);

    await user.type(screen.getByLabelText("Search people to add"), "ra");

    const results = screen.getByText("Meera Rao", { selector: "span" }).closest("li") as HTMLElement;
    expect(screen.getAllByRole("button", { name: "Add" })).toHaveLength(1);
    await user.click(within(results).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(setMember).toHaveBeenCalledWith({ projectId: "p1", employeeId: "e3", role: "MEMBER" }));
  });

  it("deactivates and reactivates tasks", async () => {
    detail();
    const user = userEvent.setup();
    render(<ProjectDetailClient id="p1" />);

    await user.click(within(screen.getByRole("row", { name: /APO-1/ })).getByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(setTaskActive).toHaveBeenCalledWith({ id: "t1", isActive: false }));

    await user.click(within(screen.getByRole("row", { name: /APO-2/ })).getByRole("button", { name: "Activate" }));
    await waitFor(() => expect(setTaskActive).toHaveBeenCalledWith({ id: "t2", isActive: true }));
  });

  it("toasts the server message when a task update fails", async () => {
    setTaskActive.mockRejectedValueOnce(new Error("Forbidden"));
    detail();
    render(<ProjectDetailClient id="p1" />);

    await userEvent.click(within(screen.getByRole("row", { name: /APO-1/ })).getByRole("button", { name: "Deactivate" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Forbidden"));
  });
});
