import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  feedbackHistory: [] as Record<string, unknown>[],
  employees: [{ id: "employee-2", fullName: "Jordan Lee", department: "Engineering", employeeCode: "E002" }],
  createFeedback: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@/hooks/auth/useMe", () => ({ useMe: () => ({ data: { id: "user-1", email: "alex@example.com", role: "EMPLOYEE" } }) }));
vi.mock("@/hooks/directory/useDirectory", () => ({
  useEmployeeDirectory: () => ({ data: { items: mocks.employees, total: mocks.employees.length }, isLoading: false, error: null }),
}));
vi.mock("@/hooks/performance/usePerformance", () => ({
  usePerformanceFeedbackHistory: () => ({ data: mocks.feedbackHistory, isLoading: false, error: null, refetch: vi.fn() }),
  useCreatePerformanceFeedback: () => ({ mutateAsync: mocks.createFeedback, isPending: false }),
}));

import FeedbackPage from "@/components/performance/FeedbackPage";

beforeEach(() => {
  mocks.feedbackHistory = [];
  mocks.createFeedback.mockReset().mockResolvedValue({});
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
});

describe("performance workflows", () => {
  it("shares feedback with the selected colleague", async () => {
    const user = userEvent.setup();
    render(<FeedbackPage />);

    await user.selectOptions(screen.getByLabelText("Feedback recipient"), "employee-2");
    fireEvent.change(screen.getByLabelText("Feedback message"), { target: { value: "Thanks for helping unblock the release." } });
    await user.click(screen.getByRole("button", { name: "Share feedback" }));

    expect(mocks.createFeedback).toHaveBeenCalledWith({
      input: {
        recipientId: "employee-2",
        category: "RECOGNITION",
        visibility: "SHARED",
        message: "Thanks for helping unblock the release.",
      },
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Feedback shared.");
  });
});
