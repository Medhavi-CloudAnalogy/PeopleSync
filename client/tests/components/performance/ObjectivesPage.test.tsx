import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  goals: [] as Record<string, unknown>[],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  progress: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@/hooks/performance/usePerformance", () => ({
  useMyGoals: () => ({ data: mocks.goals, isLoading: false, error: null, refetch: vi.fn() }),
  useCreateGoal: () => ({ mutateAsync: mocks.create, isPending: false }),
  useUpdateGoal: () => ({ mutateAsync: mocks.update, isPending: false }),
  useDeleteGoal: () => ({ mutateAsync: mocks.remove, isPending: false }),
  useUpdateGoalProgress: () => ({ mutateAsync: mocks.progress, isPending: false }),
}));

import ObjectivesPage from "@/components/performance/ObjectivesPage";

const currentQuarterRange = () => {
  const now = new Date();
  const startMonth = Math.floor(now.getMonth() / 3) * 3;
  const start = new Date(now.getFullYear(), startMonth, 1);
  const end = new Date(now.getFullYear(), startMonth + 3, 0);
  const date = (value: Date) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  return { start: date(start), end: date(end) };
};

const makeGoal = (id: string, title: string, progress = 0) => ({
  id,
  title,
  description: "Goal note",
  target: "Reach the target",
  priority: "MEDIUM",
  startsAt: currentQuarterRange().start,
  dueAt: currentQuarterRange().end,
  status: progress ? "IN_PROGRESS" : "NOT_STARTED",
  progress,
  scope: "INDIVIDUAL",
  employee: { id: "emp-1", employeeCode: "E001", firstName: "Alex", lastName: "Lee" },
  successMetric: {
    progressType: "PERCENTAGE",
    startValue: 0,
    endValue: 100,
    direction: "INCREASE_FROM",
    metricName: "Customer satisfaction",
    autoUpdate: false,
    dataSource: null,
  },
  keyResults: [{ id: `${id}-kr`, name: "Complete the first milestone", position: 0 }],
  history: [],
});

beforeEach(() => {
  mocks.goals = [makeGoal("goal-1", "Technical Learning & AI Enablement"), makeGoal("goal-2", "AI Enablement"), makeGoal("goal-3", "Client Interview Readiness")];
  mocks.create.mockReset().mockResolvedValue({ createGoal: { id: "goal-new" } });
  mocks.update.mockReset().mockResolvedValue({ updateGoal: { id: "goal-1" } });
  mocks.remove.mockReset().mockResolvedValue({ deleteGoal: true });
  mocks.progress.mockReset().mockResolvedValue({ updateGoalProgress: { id: "goal-1", progress: 50 } });
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
});

describe("ObjectivesPage", () => {
  it("filters objectives by search and status", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.selectOptions(screen.getByLabelText("Status"), "Not started");
    await user.type(screen.getByLabelText("Search objectives"), "AI");

    expect(screen.getByText("Technical Learning & AI Enablement")).toBeInTheDocument();
    expect(screen.getByText("AI Enablement")).toBeInTheDocument();
    expect(screen.queryByText("Client Interview Readiness")).not.toBeInTheDocument();
  });

  it("creates an objective with its success metric and key results", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Improve onboarding" } });
    fireEvent.change(screen.getByLabelText("Target outcome"), { target: { value: "Reduce onboarding time to 5 days" } });
    fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2030-01-01" } });
    fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2030-12-31" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    fireEvent.change(screen.getByLabelText("Metric name"), { target: { value: "Onboarding duration" } });
    await user.click(screen.getByRole("button", { name: "Add key result" }));
    fireEvent.change(screen.getByLabelText("Key result 1"), { target: { value: "Complete onboarding improvements" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add" }));

    expect(mocks.create).toHaveBeenCalledWith({
      input: expect.objectContaining({
        title: "Improve onboarding",
        target: "Reduce onboarding time to 5 days",
        startsAt: "2030-01-01",
        dueAt: "2030-12-31",
        keyResults: ["Complete onboarding improvements"],
        successMetric: expect.objectContaining({ metricName: "Onboarding duration", startValue: 0, endValue: 100 }),
      }),
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective added.");
  });

  it("requires a title and target before continuing to success measurement", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter an objective name and target outcome.");
    expect(screen.getByRole("heading", { name: "Objective details" })).toBeInTheDocument();
  });

  it("updates progress through the backend mutation", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("button", { name: "Update progress" }));
    fireEvent.change(screen.getByRole("slider", { name: "Objective progress" }), { target: { value: "50" } });
    await user.click(screen.getByRole("button", { name: "Save progress" }));

    expect(mocks.progress).toHaveBeenCalledWith(expect.objectContaining({ id: "goal-1", progress: 50 }));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective progress updated.");
  });

  it("edits an existing objective through the backend mutation", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Technical Learning Plan" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save changes" }));

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      id: "goal-1",
      input: expect.objectContaining({ title: "Technical Learning Plan", target: "Reach the target" }),
    }));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective updated.");
  });
});
