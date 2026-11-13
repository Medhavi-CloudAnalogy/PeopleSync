import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const hooks = vi.hoisted(() => ({
  useCreateProject: vi.fn(),
  useUpdateProject: vi.fn(),
  useCreateProjectTask: vi.fn(),
  useUpdateProjectTask: vi.fn(),
}));
vi.mock("@/hooks/projects/useProjects", () => hooks);

import ProjectFormDialog from "@/components/projects/ProjectFormDialog";
import TaskFormDialog from "@/components/projects/TaskFormDialog";

const createProject = vi.fn();
const updateProject = vi.fn();
const createTask = vi.fn();
const updateTask = vi.fn();

const project = {
  id: "p1", code: "APO", name: "Apollo", clientName: "Acme", status: "ACTIVE" as const,
  startsOn: "2026-01-01", endsOn: null, members: [], tasks: [],
  createdAt: "2026-01-01T10:00:00.000Z", updatedAt: "2026-01-02T10:00:00.000Z", createdBy: "hr@x.io", updatedBy: "hr@x.io",
};

beforeEach(() => {
  [createProject, updateProject, createTask, updateTask].forEach((m) => m.mockReset().mockResolvedValue({ createProject: { id: "p9" } }));
  Object.values(toast).forEach((m) => m.mockReset());
  hooks.useCreateProject.mockReturnValue({ mutateAsync: createProject, isPending: false });
  hooks.useUpdateProject.mockReturnValue({ mutateAsync: updateProject, isPending: false });
  hooks.useCreateProjectTask.mockReturnValue({ mutateAsync: createTask, isPending: false });
  hooks.useUpdateProjectTask.mockReturnValue({ mutateAsync: updateTask, isPending: false });
});

describe("ProjectFormDialog", () => {
  it("blocks submit and shows inline errors for invalid input", async () => {
    const user = userEvent.setup();
    render(<ProjectFormDialog open onOpenChange={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(screen.getByText("Name must be 2 to 100 characters.")).toBeInTheDocument();
    expect(createProject).not.toHaveBeenCalled();
  });

  it("rejects an end date before the start date", async () => {
    const user = userEvent.setup();
    render(<ProjectFormDialog open onOpenChange={vi.fn()} />);
    await user.type(screen.getByLabelText("Name"), "Apollo");
    await user.type(screen.getByLabelText("Starts on"), "2026-05-10");
    await user.type(screen.getByLabelText("Ends on"), "2026-05-01");

    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(screen.getByText("End date is before the start date.")).toBeInTheDocument();
    expect(createProject).not.toHaveBeenCalled();
  });

  it("creates a project with trimmed values and reports the new id", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const onOpenChange = vi.fn();
    render(<ProjectFormDialog open onOpenChange={onOpenChange} onSaved={onSaved} />);
    await user.type(screen.getByLabelText("Name"), "  Apollo ");

    await user.click(screen.getByRole("button", { name: "Create project" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith("p9"));
    expect(createProject).toHaveBeenCalledWith({
      input: { name: "Apollo", clientName: undefined, startsOn: undefined, endsOn: undefined },
    });
    expect(toast.success).toHaveBeenCalledWith("Project created.");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByLabelText("Code")).not.toBeInTheDocument();
    expect(screen.getByText("A project code will be generated automatically when you create the project.")).toBeInTheDocument();
  });

  it("shows the generated code as read-only when editing", () => {
    const withTask = { ...project, tasks: [{ id: "t1", code: "APO-1", name: "Dev", kind: "BILLABLE" as const, isActive: true }] };
    render(<ProjectFormDialog open onOpenChange={vi.fn()} project={withTask} />);
    expect(screen.getByLabelText("Project code")).toHaveValue("APO");
    expect(screen.getByLabelText("Project code")).toHaveAttribute("readonly");
  });

  it("updates an existing project and toasts server errors", async () => {
    const user = userEvent.setup();
    updateProject.mockRejectedValueOnce(new Error("Project code can't change"));
    render(<ProjectFormDialog open onOpenChange={vi.fn()} project={project} />);

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Project code can't change"));
    expect(updateProject).toHaveBeenCalledWith(expect.objectContaining({ id: "p1" }));
  });
});

describe("TaskFormDialog", () => {
  it("requires a name of at least 2 characters", async () => {
    const user = userEvent.setup();
    render(<TaskFormDialog projectId="p1" onClose={vi.fn()} />);
    await user.type(screen.getByLabelText("Task name"), "a");

    await user.click(screen.getByRole("button", { name: "Add task" }));

    expect(screen.getByText("Name must be 2 to 100 characters.")).toBeInTheDocument();
    expect(createTask).not.toHaveBeenCalled();
  });

  it("creates a task with the chosen kind", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<TaskFormDialog projectId="p1" onClose={onClose} />);
    await user.type(screen.getByLabelText("Task name"), "Design");
    await user.selectOptions(screen.getByLabelText("Type"), "LEARNING");

    await user.click(screen.getByRole("button", { name: "Add task" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(createTask).toHaveBeenCalledWith({ projectId: "p1", input: { name: "Design", kind: "LEARNING" } });
  });

  it("edits an existing task", async () => {
    const user = userEvent.setup();
    const task = { id: "t1", code: "APO-1", name: "Dev", kind: "BILLABLE" as const, isActive: true };
    render(<TaskFormDialog projectId="p1" task={task} onClose={vi.fn()} />);

    await user.clear(screen.getByLabelText("Task name"));
    await user.type(screen.getByLabelText("Task name"), "Development");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateTask).toHaveBeenCalledWith({ id: "t1", input: { name: "Development", kind: "BILLABLE" } }));
  });

  it("keeps the dialog open and toasts when the server rejects", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    createTask.mockRejectedValueOnce(new Error("A task with this name already exists"));
    render(<TaskFormDialog projectId="p1" onClose={onClose} />);
    await user.type(screen.getByLabelText("Task name"), "Design");

    await user.click(screen.getByRole("button", { name: "Add task" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("A task with this name already exists"));
    expect(onClose).not.toHaveBeenCalled();
  });
});
