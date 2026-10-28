import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BalanceDetails } from "@/lib/leave";
import { BalanceDetailsDialog, LeavePolicyDialog } from "@/components/leave/LeaveDialogs";

const details = {
  name: "Casual Leave",
  available: "7 days",
  consumed: "3 days",
  annualQuota: "10 days",
  accrualPolicy: "Monthly",
  accruedSoFar: "5 days",
} as BalanceDetails;

describe("BalanceDetailsDialog", () => {
  it("shows the breakdown rows", () => {
    render(<BalanceDetailsDialog details={details} onClose={() => {}} />);
    expect(screen.getByRole("dialog", { name: "Casual Leave Breakdown" })).toBeInTheDocument();
    expect(screen.getByText("7 days")).toBeInTheDocument();
    expect(screen.getByText("Accrued So Far:")).toBeInTheDocument();
    expect(screen.getByText("Monthly")).toBeInTheDocument();
  });

  it("omits optional rows when absent", () => {
    render(<BalanceDetailsDialog details={{ ...details, accruedSoFar: undefined, accrualPolicy: undefined }} onClose={() => {}} />);
    expect(screen.queryByText("Accrued So Far:")).not.toBeInTheDocument();
    expect(screen.queryByText("Accrual Policy:")).not.toBeInTheDocument();
  });

  it("closes from the Close button and with Escape", async () => {
    const onClose = vi.fn();
    render(<BalanceDetailsDialog details={details} onClose={onClose} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Close" })[0]);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("LeavePolicyDialog", () => {
  it("lists the policy sections and closes on Understood", async () => {
    const onClose = vi.fn();
    render(<LeavePolicyDialog onClose={onClose} />);
    expect(screen.getByText("1. Accrual Calculation")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Understood" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
