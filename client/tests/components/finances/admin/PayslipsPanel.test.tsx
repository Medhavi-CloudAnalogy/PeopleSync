import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { payslipFixture } from "../../../app/my-finances/fixtures";
import { newMutation, resetMutation, succeedOnMutate } from "./helpers";

const m = vi.hoisted(() => ({ publish: undefined as unknown, remove: undefined as unknown, toast: { success: vi.fn() } }));
const publish = newMutation();
const remove = newMutation();
m.publish = publish;
m.remove = remove;

vi.mock("sonner", () => ({ toast: m.toast }));
vi.mock("@/hooks/finances/useEmployeeFinance", () => ({
  usePublishPayslip: () => m.publish,
  useDeletePayslip: () => m.remove,
}));

import PayslipsPanel from "@/components/finances/admin/PayslipsPanel";

const nov = payslipFixture(11);
const oct = payslipFixture(10, { lossOfPayDays: 2, payableDays: 28, netPay: 19000 });

beforeEach(() => {
  resetMutation(publish);
  resetMutation(remove);
  m.toast.success.mockReset();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T06:00:00.000Z"));
});

describe("PayslipsPanel list", () => {
  it("says when nothing has been published", () => {
    render(<PayslipsPanel employeeId="e2" payslips={[]} />);
    expect(screen.getByText("No payslips published yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("lists payslips with their totals", () => {
    render(<PayslipsPanel employeeId="e2" payslips={[nov, oct]} />);
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("November 2026")).toBeInTheDocument();
    expect(within(rows[0]).getByText("21,875.00")).toBeInTheDocument();
    expect(within(rows[0]).getByText("1,750.00")).toBeInTheDocument();
    expect(within(rows[0]).getByText("20,125.00")).toBeInTheDocument();
    expect(within(rows[1]).getByText("28")).toBeInTheDocument();
  });
});

describe("publishing a payslip", () => {
  const open = async (payslips = [nov]) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<PayslipsPanel employeeId="e2" payslips={payslips} />);
    await user.click(screen.getByRole("button", { name: "Publish payslip" }));
    return { user, dialog: screen.getByRole("dialog") };
  };

  it("defaults to the current month", async () => {
    const { dialog } = await open();
    expect(within(dialog).getByLabelText("Year")).toHaveValue(2026);
    expect(within(dialog).getByLabelText("Month")).toHaveValue("12");
  });

  it("starts from the latest payslip's lines and working days", async () => {
    const { dialog } = await open();
    expect(within(dialog).getByLabelText("Earnings name 1")).toHaveValue("Basic");
    expect(within(dialog).getByLabelText("Earnings amount 1")).toHaveValue(14583);
    expect(within(dialog).getByLabelText("Contributions name 1")).toHaveValue("PF Employee");
    expect(within(dialog).getByLabelText("Working days")).toHaveValue(30);
    expect(within(dialog).getByLabelText("Loss of pay days")).toHaveValue(0);
  });

  it("starts with basic lines when there is no earlier payslip", async () => {
    const { dialog } = await open([]);
    expect(within(dialog).getByLabelText("Earnings name 1")).toHaveValue("Basic");
    expect(within(dialog).getByLabelText("Earnings amount 1")).toHaveValue(null);
    expect(within(dialog).getByRole("button", { name: "Publish payslip" })).toBeDisabled();
  });

  it("shows live totals and net pay", async () => {
    const { user, dialog } = await open();
    const amount = within(dialog).getByLabelText("Earnings amount 1");
    await user.clear(amount);
    await user.type(amount, "20000");
    const totals = within(dialog).getByText("Net pay").closest("dl")!;
    expect(within(totals).getByText("27,292.00")).toBeInTheDocument(); // 20,000 + 7,292
    expect(within(totals).getByText("25,542.00")).toBeInTheDocument(); // minus 1,750
  });

  it("warns when the chosen month already has a payslip", async () => {
    const { user, dialog } = await open();
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText("Month"), "11");
    expect(within(dialog).getByRole("status")).toHaveTextContent("A payslip for November 2026 already exists");
  });

  it("submits the month, days and filled lines", async () => {
    const { user, dialog } = await open();
    await user.selectOptions(within(dialog).getByLabelText("Month"), "12");
    const lop = within(dialog).getByLabelText("Loss of pay days");
    await user.clear(lop);
    await user.type(lop, "1.5");
    await user.click(within(dialog).getByRole("button", { name: "Add earning" }));
    await user.type(within(dialog).getByLabelText("Earnings name 3"), "Bonus");
    await user.type(within(dialog).getByLabelText("Earnings amount 3"), "500");
    await user.click(within(dialog).getByRole("button", { name: "Add earning" })); // left blank, dropped
    await user.click(within(dialog).getByRole("button", { name: "Publish payslip" }));

    expect(publish.mutate.mock.calls[0][0]).toEqual({
      year: 2026,
      month: 12,
      totalWorkingDays: 30,
      lossOfPayDays: 1.5,
      earnings: [{ name: "Basic", amount: 14583 }, { name: "HRA", amount: 7292 }, { name: "Bonus", amount: 500 }],
      contributions: [{ name: "PF Employee", amount: 1750 }],
    });
  });

  it("closes and confirms on success", async () => {
    succeedOnMutate(publish);
    const { user, dialog } = await open();
    await user.click(within(dialog).getByRole("button", { name: "Publish payslip" }));
    expect(m.toast.success).toHaveBeenCalledWith("Payslip for December 2026 published.");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the server's error", async () => {
    publish.error = new Error("Cannot publish a payslip for a month that has not started");
    const { dialog } = await open();
    expect(within(dialog).getByRole("alert")).toHaveTextContent(/not started/);
  });
});

describe("editing a payslip", () => {
  it("locks the period and keeps the payslip's own loss of pay", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<PayslipsPanel employeeId="e2" payslips={[nov, oct]} />);
    await user.click(screen.getByRole("button", { name: "Edit payslip October 2026" }));
    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByText("Edit payslip, October 2026")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Year")).toBeDisabled();
    expect(within(dialog).getByLabelText("Month")).toBeDisabled();
    expect(within(dialog).getByLabelText("Month")).toHaveValue("10");
    expect(within(dialog).getByLabelText("Loss of pay days")).toHaveValue(2);
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(publish.mutate.mock.calls[0][0]).toMatchObject({ year: 2026, month: 10, lossOfPayDays: 2 });
  });
});

describe("deleting a payslip", () => {
  it("asks first, then deletes the right one", async () => {
    succeedOnMutate(remove);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<PayslipsPanel employeeId="e2" payslips={[nov, oct]} />);
    await user.click(screen.getByRole("button", { name: "Delete payslip October 2026" }));
    expect(screen.getByText(/Delete the payslip for October 2026/)).toBeInTheDocument();
    expect(remove.mutate).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete payslip" }));
    expect(remove.mutate.mock.calls[0][0]).toBe("p10");
    expect(m.toast.success).toHaveBeenCalledWith("Payslip deleted.");
  });

  it("does nothing when cancelled", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<PayslipsPanel employeeId="e2" payslips={[nov]} />);
    await user.click(screen.getByRole("button", { name: "Delete payslip November 2026" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(remove.mutate).not.toHaveBeenCalled();
  });
});
