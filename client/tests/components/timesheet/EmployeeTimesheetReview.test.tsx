import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

const hooks = vi.hoisted(() => ({ useEmployeeTimesheet: vi.fn(), useReviewTimesheet: vi.fn() }));
vi.mock("@/hooks/timesheets/useTimesheet", () => hooks);

import EmployeeTimesheetReview from "@/components/timesheet/EmployeeTimesheetReview";

const dates = ["2026-03-02", "2026-03-03", "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07", "2026-03-08"];

const sheet = (rowOver: Record<string, unknown> = {}) => ({
  weekStart: "2026-03-02",
  weekEnd: "2026-03-08",
  status: "SUBMITTED",
  days: dates.map((date, i) => ({ date, isWeeklyOff: i >= 5, minutes: i === 1 ? 480 : 0, timeOffMinutes: 0 })),
  totals: { expectedMinutes: 2400, loggedMinutes: 480, billableMinutes: 480, nonBillableMinutes: 0, timeOffMinutes: 0 },
  rows: [
    {
      canReview: true,
      task: {
        id: "t1",
        code: "DEV",
        name: "Development",
        kind: "BILLABLE",
        project: { id: "p1", code: "PRJ", name: "Apollo", clientName: null },
      },
      entries: [
        {
          id: "en1",
          date: "2026-03-03",
          minutes: 480,
          comment: "Built the thing",
          status: "SUBMITTED",
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
        },
      ],
      ...rowOver,
    },
  ],
});

const mutateAsync = vi.fn();

function renderReview(data: unknown = sheet(), query: Record<string, unknown> = {}) {
  hooks.useEmployeeTimesheet.mockReturnValue({ data, isLoading: false, error: null, refetch: vi.fn(), ...query });
  hooks.useReviewTimesheet.mockReturnValue({ mutateAsync, isPending: false });
  return render(<EmployeeTimesheetReview employeeId="e2" initialWeek="2026-03-02" employeeName="Asha Rao" employeeCode="E-102" />);
}

beforeEach(() => {
  mutateAsync.mockReset().mockResolvedValue(2);
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("EmployeeTimesheetReview states", () => {
  it("shows a skeleton while loading", () => {
    renderReview(undefined, { isLoading: true });
    expect(screen.getByRole("status", { name: "Loading employee timesheet" })).toBeInTheDocument();
  });

  it("explains missing access without offering a retry", () => {
    renderReview(undefined, { error: new Error("Forbidden") });
    expect(screen.getByRole("heading", { name: /don't have access/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("lets the reviewer retry other load errors", async () => {
    const refetch = vi.fn();
    renderReview(undefined, { error: new Error("Network down"), refetch });
    expect(screen.getByRole("heading", { name: /could not load/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows an empty state when nothing was submitted", () => {
    renderReview({ ...sheet(), rows: [] });
    expect(screen.getByText("Nothing submitted for this week")).toBeInTheDocument();
  });

  it("shows the employee name and code", () => {
    renderReview();
    expect(screen.getByRole("heading", { name: "Asha Rao" })).toBeInTheDocument();
    expect(screen.getByText("Employee code E-102")).toBeInTheDocument();
  });

  it("only offers actions on rows the viewer can review", () => {
    renderReview(sheet({ canReview: false }));
    expect(screen.queryByRole("button", { name: /approve/i })).not.toBeInTheDocument();
    expect(screen.getByText("Awaiting review by another approver")).toBeInTheDocument();
  });
});

describe("approving", () => {
  it("asks for confirmation and sends the review", async () => {
    renderReview();
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/1 day \(8:00 hours\)/)).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm approval" }));
    expect(mutateAsync).toHaveBeenCalledWith({ employeeId: "e2", weekStart: "2026-03-02", taskId: "t1", approve: true });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Development approved."));
  });

  it("does nothing when the confirmation is cancelled", async () => {
    renderReview();
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("reports a failure with the server message", async () => {
    mutateAsync.mockRejectedValue(new Error("Some entries were just reviewed by someone else"));
    renderReview();
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Confirm approval" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Some entries were just reviewed by someone else"));
  });
});

describe("rejecting", () => {
  const openReject = async () => {
    renderReview();
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    return screen.findByRole("dialog");
  };

  it("keeps the submit button disabled until the comment is long enough", async () => {
    const dialog = await openReject();
    const submit = within(dialog).getByRole("button", { name: "Reject entries" });
    const box = within(dialog).getByLabelText("Comment");

    expect(submit).toBeDisabled();
    await userEvent.type(box, "ab");
    expect(submit).toBeDisabled();
    expect(within(dialog).getByText("Enter at least 3 non-whitespace characters.")).toBeInTheDocument();

    await userEvent.type(box, "c");
    expect(submit).toBeEnabled();
  });

  it("does not count whitespace as a comment", async () => {
    const dialog = await openReject();
    await userEvent.type(within(dialog).getByLabelText("Comment"), "     ");
    expect(within(dialog).getByRole("button", { name: "Reject entries" })).toBeDisabled();
  });

  it("shows a live character counter and caps the comment at 500", async () => {
    const dialog = await openReject();
    const box = within(dialog).getByLabelText("Comment");
    expect(within(dialog).getByText("0/500")).toBeInTheDocument();
    await userEvent.type(box, "Needs more detail");
    expect(within(dialog).getByText("17/500")).toBeInTheDocument();
    expect(box).toHaveAttribute("maxlength", "500");
  });

  it("sends the trimmed comment and confirms", async () => {
    const dialog = await openReject();
    await userEvent.type(within(dialog).getByLabelText("Comment"), "  Please add detail  ");
    await userEvent.click(within(dialog).getByRole("button", { name: "Reject entries" }));

    expect(mutateAsync).toHaveBeenCalledWith({
      employeeId: "e2",
      weekStart: "2026-03-02",
      taskId: "t1",
      approve: false,
      note: "Please add detail",
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Development rejected."));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("starts with an empty comment every time it opens", async () => {
    const dialog = await openReject();
    await userEvent.type(within(dialog).getByLabelText("Comment"), "first attempt");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(within(await screen.findByRole("dialog")).getByLabelText("Comment")).toHaveValue("");
  });

  it("keeps the dialog open and reports the error when rejecting fails", async () => {
    mutateAsync.mockRejectedValue(new Error("Nothing to review"));
    const dialog = await openReject();
    await userEvent.type(within(dialog).getByLabelText("Comment"), "Needs detail");
    await userEvent.click(within(dialog).getByRole("button", { name: "Reject entries" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nothing to review"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
