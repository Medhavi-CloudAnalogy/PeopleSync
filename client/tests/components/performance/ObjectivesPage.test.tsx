import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  goals: [] as Record<string, unknown>[],
  directReports: [] as { id: string; fullName: string }[],
  role: "EMPLOYEE",
  create: vi.fn(),
  addTask: vi.fn(),
  update: vi.fn(),
  updateKeyResult: vi.fn(),
  deleteKeyResult: vi.fn(),
  remove: vi.fn(),
  progress: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@/hooks/auth/useMe", () => ({
  useMe: () => ({
    data: {
      id: "user-1",
      email: "alex@example.com",
      role: mocks.role,
      employee: { id: "emp-1", firstName: "Alex", lastName: "Lee", fullName: "Alex Lee" },
    },
  }),
}));
vi.mock("@/hooks/directory/useDirectory", () => ({
  useDirectReports: () => ({ data: { items: mocks.directReports }, isLoading: false, error: null, refetch: vi.fn() }),
}));
vi.mock("@/hooks/performance/usePerformance", () => ({
  useGoals: () => ({ data: mocks.goals, isLoading: false, error: null, refetch: vi.fn() }),
  useMyGoals: () => ({ data: mocks.goals, isLoading: false, error: null, refetch: vi.fn() }),
  useCreateGoal: () => ({ mutateAsync: mocks.create, isPending: false }),
  useAddGoalKeyResult: () => ({ mutateAsync: mocks.addTask, isPending: false }),
  useUpdateGoal: () => ({ mutateAsync: mocks.update, isPending: false }),
  useUpdateGoalKeyResult: () => ({ mutateAsync: mocks.updateKeyResult, isPending: false }),
  useDeleteGoalKeyResult: () => ({ mutateAsync: mocks.deleteKeyResult, isPending: false }),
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

const makeGoal = (id: string, title: string, progress = 0) => {
  const dates = currentQuarterRange();
  const employee = { id: "emp-1", employeeCode: "E001", firstName: "Alex", lastName: "Lee" };
  const successMetric = {
    progressType: "PERCENTAGE",
    startValue: 0,
    endValue: 100,
    direction: "INCREASE_FROM",
    metricName: "Customer satisfaction",
    autoUpdate: false,
    dataSource: null,
  };
  return {
    id,
    title,
    description: "Goal note",
    target: "Reach the target",
    priority: "MEDIUM",
    startsAt: dates.start,
    dueAt: dates.end,
    status: progress ? "IN_PROGRESS" : "NOT_STARTED",
    progress,
    approvalStatus: "APPROVED",
    changeRequestPending: false,
    deletionRequested: false,
    scope: "INDIVIDUAL",
    employee,
    successMetric,
    keyResults: [{
      id: `${id}-kr`,
      name: "Complete the first milestone",
      position: 0,
      completed: false,
      details: {
        progress: 0,
        deletionRequested: false,
        description: null,
        scope: "INDIVIDUAL",
        priority: "MEDIUM",
        startsAt: dates.start,
        dueAt: dates.end,
        successMetric,
        employee,
      },
    }],
    history: [],
  };
};

beforeEach(() => {
  mocks.role = "EMPLOYEE";
  mocks.directReports = [];
  mocks.goals = [
    makeGoal("goal-1", "Technical Learning & AI Enablement"),
    makeGoal("goal-2", "AI Enablement"),
    makeGoal("goal-3", "Client Interview Readiness"),
    { ...makeGoal("goal-past", "Historical objective"), startsAt: "2024-07-01", dueAt: "2024-09-30" },
  ];
  mocks.create.mockReset().mockResolvedValue({ createGoal: { id: "goal-new" } });
  mocks.addTask.mockReset().mockResolvedValue(true);
  mocks.update.mockReset().mockResolvedValue({ updateGoal: { id: "goal-1" } });
  mocks.updateKeyResult.mockReset().mockResolvedValue({ updateGoalKeyResult: { id: "goal-1-kr" } });
  mocks.deleteKeyResult.mockReset().mockResolvedValue({ deleteGoalKeyResult: true });
  mocks.remove.mockReset().mockResolvedValue({ deleteGoal: true });
  mocks.progress.mockReset().mockResolvedValue({ updateGoalProgress: { id: "goal-1", progress: 50 } });
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
});

describe("ObjectivesPage", () => {
  it("creates an assignment with the selected direct report as owner", async () => {
    const user = userEvent.setup();
    mocks.role = "MANAGER";
    mocks.directReports = [{ id: "emp-1", fullName: "Alex Lee" }];
    render(<ObjectivesPage assignmentMode />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Assign objectives to" }), "emp-1");
    await user.click(screen.getByRole("button", { name: "Assign objective" }));
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Team objective" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add" }));

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      input: expect.objectContaining({ employeeId: "emp-1", title: "Team objective" }),
    }));
  });

  it("does not send the employee owner ID when editing an assigned objective", async () => {
    const user = userEvent.setup();
    mocks.role = "MANAGER";
    mocks.directReports = [{ id: "emp-1", fullName: "Alex Lee" }];
    render(<ObjectivesPage assignmentMode />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Assign objectives to" }), "emp-1");
    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Updated team objective" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save changes" }));

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      id: "goal-1",
      input: expect.objectContaining({ title: "Updated team objective" }),
    }));
    expect(mocks.update.mock.calls[0][0].input).not.toHaveProperty("employeeId");
  });

  it("shows the signed-in employee name in the owner field", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    expect(within(screen.getByRole("group", { name: "Owner" })).getByText("Alex Lee")).toBeInTheDocument();
  });

  it("offers past and upcoming quarters in the timeframe picker", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    const now = new Date();
    const currentQuarter = Math.floor(now.getMonth() / 3) + 1;
    const previousQuarter = currentQuarter === 1 ? `Q4-${now.getFullYear() - 1}` : `Q${currentQuarter - 1}-${now.getFullYear()}`;
    const nextQuarter = currentQuarter === 4 ? `Q1-${now.getFullYear() + 1}` : `Q${currentQuarter + 1}-${now.getFullYear()}`;

    await user.click(screen.getByRole("button", { name: "Timeframe" }));
    await user.click(screen.getByRole("button", { name: "Select timeframes" }));

    expect(screen.getByRole("checkbox", { name: previousQuarter })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: nextQuarter })).toBeInTheDocument();
  });

  it("updates quarter sections for timeframe categories and search selections", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    const now = new Date();
    const year = now.getFullYear();

    await user.click(screen.getByRole("button", { name: "Timeframe" }));
    await user.click(screen.getByRole("button", { name: "Past timeframes" }));
    expect(screen.getByRole("heading", { name: "Q3-2024" })).toBeInTheDocument();
    expect(screen.getByText("Historical objective")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Timeframe" }));
    await user.click(screen.getByRole("button", { name: "Future timeframes" }));
    expect(screen.getByRole("button", { name: "Collapse Q1-2027" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand Q4-2027" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Timeframe" }));
    await user.click(screen.getByRole("button", { name: "Select timeframes" }));
    await user.type(screen.getByRole("textbox", { name: "Search quarters" }), "q1");
    expect(screen.getByRole("checkbox", { name: `Q1-${year}` })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: `Q1-${year + 1}` })).toBeInTheDocument();
  });

  it("filters objectives by search and status", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.selectOptions(screen.getByLabelText("Status"), "Not started");
    await user.type(screen.getByLabelText("Search objectives"), "AI");

    expect(screen.getByText("Technical Learning & AI Enablement")).toBeInTheDocument();
    expect(screen.getByText("AI Enablement")).toBeInTheDocument();
    expect(screen.queryByText("Client Interview Readiness")).not.toBeInTheDocument();
  });

  it("checks in a sub-objective progress value and optional note", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));

    const slider = screen.getByRole("slider", {
      name: "Progress for sub-objective Complete the first milestone",
    });
    fireEvent.change(slider, { target: { value: "65" } });
    expect(slider).toHaveValue("65");
    fireEvent.pointerUp(slider);
    expect(screen.getByRole("dialog", { name: "Progress and status" })).toBeInTheDocument();
    expect(screen.getByText("Current value:")).toBeInTheDocument();
    expect(screen.getByText("Target:")).toBeInTheDocument();
    const newValueInput = screen.getByRole("spinbutton", { name: "New value" });
    fireEvent.change(newValueInput, { target: { value: "101" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a whole number from 0 to 100.");
    expect(screen.getByRole("button", { name: "Check-in" })).toBeDisabled();
    fireEvent.change(newValueInput, { target: { value: "65" } });
    expect(screen.getByRole("status", { name: "New status: Needs attention" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add note" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Update note" }), {
      target: { value: "Completed the first API milestone." },
    });
    await user.click(screen.getByRole("button", { name: "Check-in" }));

    await waitFor(() => {
      expect(mocks.updateKeyResult).toHaveBeenCalledWith({
        goalId: "goal-1",
        keyResultId: "goal-1-kr",
        input: { progress: 65, comment: "Completed the first API milestone." },
      });
    });
  });

  it("creates an objective with its success metric and key results", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Improve onboarding" } });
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
        target: "Improve onboarding",
        startsAt: "2030-01-01",
        dueAt: "2030-12-31",
        keyResults: ["Complete onboarding improvements"],
        successMetric: expect.objectContaining({ metricName: "Onboarding duration", startValue: 0, endValue: 100 }),
      }),
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective added and sent for manager approval.");
  });

  it("shows a newly created objective in the active timeframe", async () => {
    const user = userEvent.setup();
    mocks.create.mockImplementation(async ({ input }: { input: { title: string; startsAt: string; dueAt: string } }) => {
      mocks.goals = [
        { ...makeGoal("goal-new", input.title), startsAt: input.startsAt, dueAt: input.dueAt },
        ...mocks.goals,
      ];
      return { createGoal: { id: "goal-new" } };
    });
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "New active objective" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add" }));

    expect(await screen.findByText("New active objective")).toBeInTheDocument();
  });

  it("creates an objective with the year and dates for its selected quarter", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Timeframe" }));
    await user.click(screen.getByRole("button", { name: "Future timeframes" }));
    await user.click(screen.getByRole("button", { name: "Add Objectives" }));

    expect(screen.getByRole("combobox", { name: "Timeframe" })).toHaveValue("Q1-2027");
    expect(screen.getByLabelText("Start date")).toHaveValue("2027-01-01");
    expect(screen.getByLabelText("End date")).toHaveValue("2027-03-31");

    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Prepare for next year" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add" }));

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      input: expect.objectContaining({
        startsAt: "2027-01-01",
        dueAt: "2027-03-31",
      }),
    }));
  });

  it("requires a title and target before continuing to success measurement", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter an objective name.");
    expect(screen.getByRole("heading", { name: "Objective details" })).toBeInTheDocument();
  });

  it("updates progress through the backend mutation", async () => {
    const user = userEvent.setup();
    mocks.goals = [{ ...makeGoal("goal-1", "Technical Learning & AI Enablement"), keyResults: [] }];
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Update progress for Technical Learning & AI Enablement" }));
    fireEvent.change(screen.getByRole("slider", { name: "Objective progress" }), { target: { value: "50" } });
    await user.click(screen.getByRole("button", { name: "Save progress" }));

    expect(mocks.progress).toHaveBeenCalledWith(expect.objectContaining({ id: "goal-1", progress: 50 }));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective progress updated.");
  });

  it("keeps employee objective progress pending manager approval", async () => {
    mocks.goals = [{
      ...makeGoal("goal-1", "Technical Learning & AI Enablement"),
      approvalStatus: "PENDING",
    }];
    render(<ObjectivesPage />);

    expect(screen.getByText("Pending approval")).toBeInTheDocument();
    expect(screen.getByRole("button", {
      name: "Progress from sub-objectives for Technical Learning & AI Enablement: 0%",
    })).toBeDisabled();
  });

  it("formats legacy epoch timestamps in objective history without crashing", async () => {
    const user = userEvent.setup();
    mocks.goals = [{
      ...makeGoal("history-date", "History date objective"),
      history: [{ id: "history-1", progress: 0, status: "NOT_STARTED", createdAt: "1790812800000", actor: null, comment: "Created" }],
    }];
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Expand History date objective" }));
    await user.click(screen.getByRole("button", { name: "Open subtopic Complete the first milestone" }));
    await user.click(screen.getByRole("tab", { name: "Activity" }));

    expect(within(screen.getByRole("tabpanel", { name: "Activity" })).getByText(/Oct 01, 2026/)).toBeInTheDocument();
  });

  it("edits an existing objective through the backend mutation", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Objective name"), { target: { value: "Technical Learning Plan" } });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save changes" }));

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      id: "goal-1",
      input: expect.objectContaining({ title: "Technical Learning Plan" }),
    }));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective changes sent to your manager for approval.");
  });

  it("opens the reference-style parent task drawer when adding a sub-objective", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));
    expect(screen.getByText("Complete the first milestone")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add sub-objective to Technical Learning & AI Enablement" }));
    expect(screen.getByRole("heading", { name: "Add Sub-objective" })).toBeInTheDocument();
    expect(screen.getByText("This will become the parent of the sub-objective you're creating")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Task name" }), {
      target: { value: "Improve API design skills" },
    });
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.addTask).toHaveBeenCalledWith({
      goalId: "goal-1",
      input: expect.objectContaining({
        name: "Improve API design skills",
        scope: "INDIVIDUAL",
        priority: "MEDIUM",
        startsAt: currentQuarterRange().start,
        dueAt: currentQuarterRange().end,
        successMetric: expect.objectContaining({
          progressType: "PERCENTAGE",
          startValue: 0,
          endValue: 100,
        }),
      }),
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("aligns sub-objective columns with the parent objective row", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));

    const parentRow = screen.getByRole("button", { name: "Collapse Technical Learning & AI Enablement" }).closest("div.grid");
    const subObjectiveRow = screen.getByRole("button", { name: "Open subtopic Complete the first milestone" }).closest("li");
    const columns = "grid-cols-[minmax(240px,1fr)_112px_180px_140px_180px_32px]";

    expect(parentRow).toHaveClass(columns);
    expect(subObjectiveRow).toHaveClass(columns);
    expect(subObjectiveRow?.parentElement).not.toHaveClass("ml-12");
  });

  it("adds a key result from the objective action menu", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Add key result" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Key result" }), {
      target: { value: "Launch customer survey" },
    });
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save changes" }));

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      id: "goal-1",
      input: expect.objectContaining({
        keyResults: ["Complete the first milestone", "Launch customer survey"],
      }),
    }));
  });

  it("opens a parent-aware task drawer and saves independent task details", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Add task" }));
    expect(screen.getByRole("heading", { name: "Add Task" })).toBeInTheDocument();
    expect(screen.getByText("This will become the parent of the task you're creating")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByText("Technical Learning & AI Enablement")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByText("Alex Lee")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Task name" }), {
      target: { value: "Complete API design course" },
    });
    await user.click(screen.getByRole("button", { name: /Add description/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "Task description" }), {
      target: { value: "Finish the API course and document learnings." },
    });
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.addTask).toHaveBeenCalledWith({
      goalId: "goal-1",
      input: expect.objectContaining({
        name: "Complete API design course",
        description: "Finish the API course and document learnings.",
        scope: "INDIVIDUAL",
        startsAt: currentQuarterRange().start,
        dueAt: currentQuarterRange().end,
        successMetric: expect.objectContaining({
          progressType: "PERCENTAGE",
          startValue: 0,
          endValue: 100,
          direction: "INCREASE_FROM",
        }),
      }),
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("opens a focused subtopic panel with parent progress and activity", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("button", { name: "Open subtopic Complete the first milestone" }));

    expect(screen.getByRole("heading", { name: "Complete the first milestone" })).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByText("Alex Lee")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Complete the first milestone progress history" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Activity" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Add note" }), {
      target: { value: "Reviewed the next milestone" },
    });
    await user.click(screen.getByRole("button", { name: "Add note" }));

    expect(mocks.progress).toHaveBeenCalledWith({
      id: "goal-1",
      progress: 0,
      comment: "Reviewed the next milestone",
    });
  });

  it("opens the objective editor to edit a sub-objective and saves its independent details", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("button", { name: "Actions for sub-objective Complete the first milestone" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));

    expect(screen.getByRole("heading", { name: "Edit Objective" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Objective name" }), {
      target: { value: "Design a stable public API" },
    });
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(mocks.updateKeyResult).toHaveBeenCalledWith(expect.objectContaining({
      goalId: "goal-1",
      keyResultId: "goal-1-kr",
      input: expect.objectContaining({
        name: "Design a stable public API",
        scope: "INDIVIDUAL",
        startsAt: currentQuarterRange().start,
        dueAt: currentQuarterRange().end,
        successMetric: expect.objectContaining({
          progressType: "PERCENTAGE",
          startValue: 0,
          endValue: 100,
        }),
      }),
    }));
  });

  it("closes or deletes only the selected sub-objective from its menu", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getByRole("button", { name: "Expand Technical Learning & AI Enablement" }));

    await user.click(screen.getByRole("button", { name: "Actions for sub-objective Complete the first milestone" }));
    await user.click(screen.getByRole("menuitem", { name: "Close" }));
    expect(mocks.updateKeyResult).toHaveBeenCalledWith({
      goalId: "goal-1",
      keyResultId: "goal-1-kr",
      input: { completed: true },
    });

    await user.click(screen.getByRole("button", { name: "Actions for sub-objective Complete the first milestone" }));
    await user.click(screen.getByRole("menuitem", { name: "Request deletion" }));
    expect(screen.getByRole("heading", { name: "Request sub-objective removal?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Request removal" }));
    expect(mocks.deleteKeyResult).toHaveBeenCalledWith({ goalId: "goal-1", keyResultId: "goal-1-kr" });
  });

  it("closes and clones objectives from the action menu", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Close" }));
    expect(mocks.update).toHaveBeenCalledWith({
      id: "goal-1",
      input: { status: "COMPLETED" },
    });

    await user.click(screen.getByRole("button", { name: "Actions for AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Clone" }));
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      input: expect.objectContaining({
        title: "AI Enablement (copy)",
        keyResults: ["Complete the first milestone"],
      }),
    }));
  });

  it("opens edit and delete flows from the objective action menu", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(screen.getByRole("textbox", { name: "Objective name" })).toHaveValue("Technical Learning & AI Enablement");
    await user.click(screen.getByRole("button", { name: "Close drawer" }));

    await user.click(screen.getByRole("button", { name: "Actions for Technical Learning & AI Enablement" }));
    await user.click(screen.getByRole("menuitem", { name: "Request deletion" }));
    expect(screen.getByRole("heading", { name: "Request objective removal?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Request removal" }));
    expect(mocks.remove).toHaveBeenCalledWith({ id: "goal-1" });
  });

  it("disables deletion requests until an objective is approved", async () => {
    const user = userEvent.setup();
    mocks.goals = [{ ...makeGoal("goal-1", "Pending objective"), approvalStatus: "PENDING" }];
    render(<ObjectivesPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Pending objective" }));

    expect(screen.getByRole("menuitem", { name: "Request deletion" })).toBeDisabled();
  });
});
