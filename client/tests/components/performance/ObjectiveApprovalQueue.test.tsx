import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  approvals: [] as Record<string, unknown>[],
  review: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@/hooks/performance/usePerformance", () => ({
  usePendingGoalApprovals: () => ({ data: mocks.approvals, isLoading: false, error: null, refetch: vi.fn() }),
  useReviewGoalApproval: () => ({ mutateAsync: mocks.review, isPending: false }),
}));

import { ObjectiveApprovalQueue } from "@/components/performance/ObjectiveApprovalQueue";

beforeEach(() => {
  mocks.approvals = [{
    id: "goal-1",
    title: "Improve customer satisfaction",
    description: "Raise survey scores",
    target: "Reach 90",
    priority: "HIGH",
    startsAt: "2026-01-01",
    dueAt: "2026-03-31",
    status: "NOT_STARTED",
    progress: 0,
    approvalStatus: "PENDING",
    scope: "INDIVIDUAL",
    employee: { id: "employee-1", firstName: "Alex", lastName: "Lee", employeeCode: "E001" },
    successMetric: null,
    keyResults: [{ id: "key-result-1", name: "Collect survey responses", position: 0, completed: false }],
    history: [],
  }];
  mocks.review.mockReset().mockResolvedValue({});
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
});

describe("ObjectiveApprovalQueue", () => {
  it("shows submitted objectives and approves the selected item", async () => {
    const user = userEvent.setup();
    render(<ObjectiveApprovalQueue enabled />);

    expect(screen.getByText("Improve customer satisfaction")).toBeInTheDocument();
    expect(screen.getByText(/Alex Lee/)).toBeInTheDocument();
    expect(screen.getByText("Collect survey responses")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Approve" }));

    expect(mocks.review).toHaveBeenCalledWith({ id: "goal-1", decision: "APPROVE" });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective approved.");
  });

  it("rejects an objective with the manager's optional review note", async () => {
    const user = userEvent.setup();
    render(<ObjectiveApprovalQueue enabled />);

    await user.click(screen.getByRole("button", { name: "Reject" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Review note" }), {
      target: { value: "Please clarify the measure." },
    });
    await user.click(screen.getByRole("button", { name: "Reject objective" }));

    expect(mocks.review).toHaveBeenCalledWith({
      id: "goal-1",
      decision: "REJECT",
      note: "Please clarify the measure.",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Objective rejected.");
  });

  it("shows an empty state when no objectives need approval", () => {
    mocks.approvals = [];
    render(<ObjectiveApprovalQueue enabled />);

    expect(screen.getByText("Objectives that need your review will appear here.")).toBeInTheDocument();
  });
});
