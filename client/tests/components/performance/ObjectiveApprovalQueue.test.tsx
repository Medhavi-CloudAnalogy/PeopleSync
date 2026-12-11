import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  approvals: [] as Record<string, unknown>[],
  requests: [] as Record<string, unknown>[],
  review: vi.fn(),
  reviewRequest: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@/hooks/performance/usePerformance", () => ({
  usePendingGoalApprovals: () => ({ data: mocks.approvals, isLoading: false, error: null, refetch: vi.fn() }),
  usePendingGoalChangeRequests: () => ({ data: mocks.requests, isLoading: false, error: null, refetch: vi.fn() }),
  useReviewGoalApproval: () => ({ mutateAsync: mocks.review, isPending: false }),
  useReviewGoalChangeRequest: () => ({ mutateAsync: mocks.reviewRequest, isPending: false }),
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
    changeRequestPending: false,
    deletionRequested: false,
    scope: "INDIVIDUAL",
    employee: { id: "employee-1", firstName: "Alex", lastName: "Lee", employeeCode: "E001" },
    successMetric: null,
    keyResults: [{
      id: "key-result-1",
      name: "Collect survey responses",
      position: 0,
      completed: false,
      details: { progress: 35, deletionRequested: false, dueAt: "2026-03-31", employee: null },
    }],
    history: [],
  }];
  mocks.requests = [];
  mocks.review.mockReset().mockResolvedValue({});
  mocks.reviewRequest.mockReset().mockResolvedValue(true);
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
});

describe("ObjectiveApprovalQueue", () => {
  it("shows submitted objectives and approves the selected item", async () => {
    const user = userEvent.setup();
    render(<ObjectiveApprovalQueue enabled />);

    expect(screen.getByRole("heading", { name: "Improve customer satisfaction" })).toBeInTheDocument();
    expect(screen.getAllByText(/Alex Lee/).length).toBeGreaterThan(0);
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
    mocks.requests = [];
    render(<ObjectiveApprovalQueue enabled />);

    expect(screen.getByText("Objectives that need your review will appear here.")).toBeInTheDocument();
  });

  it("shows full sub-objective progress and reviews deletion requests", async () => {
    const user = userEvent.setup();
    const goal = mocks.approvals[0];
    mocks.approvals = [];
    mocks.requests = [{
      id: "change-1",
      type: "DELETE_KEY_RESULT",
      keyResultId: "key-result-1",
      keyResultName: "Collect survey responses",
      requester: { id: "employee-1", firstName: "Alex", lastName: "Lee", employeeCode: "E001" },
      createdAt: "2026-01-02T10:00:00.000Z",
      requestedChanges: null,
      goal,
    }];
    render(<ObjectiveApprovalQueue enabled />);

    expect(screen.getByText("35%")).toBeInTheDocument();
    expect(screen.getByText("Delete sub-objective: Collect survey responses")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Approve" }));

    expect(mocks.reviewRequest).toHaveBeenCalledWith({ id: "change-1", decision: "APPROVE" });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Change request approved.");
  });
});
