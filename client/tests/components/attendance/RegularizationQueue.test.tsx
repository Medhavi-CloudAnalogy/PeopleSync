import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ useMe: vi.fn(), useRegularizationQueue: vi.fn(), useReviewRegularization: vi.fn() }));
vi.mock("@/hooks/auth/useMe", () => ({ useMe: hooks.useMe }));
vi.mock("@/hooks/attendance/useRegularization", () => ({
  useRegularizationQueue: hooks.useRegularizationQueue,
  useReviewRegularization: hooks.useReviewRegularization,
}));
vi.mock("@/components/common/Pagination", () => ({ default: () => null }));

import RegularizationQueue from "@/components/attendance/RegularizationQueue";

const mutateAsync = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  hooks.useMe.mockReturnValue({ data: { role: "MANAGER" }, isLoading: false, isError: false });
  hooks.useReviewRegularization.mockReturnValue({ mutateAsync, isPending: false });
  hooks.useRegularizationQueue.mockReturnValue({
    data: { page: 1, pageSize: 20, total: 1, items: [{
      id: "r1", employee: { firstName: "Ann", lastName: "Lee", employeeCode: "E1" },
      date: "2026-10-27", status: "PENDING", reason: "Forgot clock in",
      entries: [{ clockIn: "2026-10-27T04:00:00Z", clockOut: "2026-10-27T12:00:00Z" }],
    }] }, isLoading: false, isError: false,
  });
});

describe("regularization review", () => {
  it("requires a note before rejection and submits it", async () => {
    const user = userEvent.setup();
    render(<RegularizationQueue />);
    expect(screen.getByText(/Ann Lee/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reject" }));
    expect(screen.getByRole("alert")).toHaveTextContent("at least 3 characters");
    expect(mutateAsync).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/Review note/), "Needs details");
    await user.click(screen.getByRole("button", { name: "Reject" }));
    expect(mutateAsync).toHaveBeenCalledWith({ id: "r1", approve: false, note: "Needs details" });
  });

  it("uses the cancelled filter and denies non-reviewers", () => {
    hooks.useMe.mockReturnValue({ data: { role: "EMPLOYEE" }, isLoading: false, isError: false });
    render(<RegularizationQueue initialStatus="CANCELLED" />);
    expect(hooks.useRegularizationQueue).toHaveBeenCalledWith({ page: 1, pageSize: 20, status: "CANCELLED" }, false);
    expect(screen.getByRole("alert")).toHaveTextContent("do not have access");
  });
});
