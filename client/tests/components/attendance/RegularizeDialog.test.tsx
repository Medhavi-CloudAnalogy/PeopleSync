import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ useMyRegularizationBalance: vi.fn(), useRequestRegularization: vi.fn() }));
vi.mock("@/hooks/attendance/useRegularization", () => hooks);

import RegularizeDialog from "@/components/attendance/RegularizeDialog";

const mutate = vi.fn();
const onClose = vi.fn();
const target = { date: "2026-10-27", shift: { startTime: "09:00", endTime: "18:00" } };

function renderDialog(opts: { balance?: unknown; request?: Record<string, unknown>; target?: unknown } = {}) {
  hooks.useMyRegularizationBalance.mockReturnValue({ data: "balance" in opts ? opts.balance : { limit: 3, used: 1, remaining: 2 } });
  hooks.useRequestRegularization.mockReturnValue({ mutate, isPending: false, isError: false, error: null, ...opts.request });
  return render(<RegularizeDialog target={("target" in opts ? opts.target : target) as never} onClose={onClose} />);
}

const clockIns = () => screen.getAllByLabelText("Clock in") as HTMLInputElement[];
const clockOuts = () => screen.getAllByLabelText("Clock out") as HTMLInputElement[];
const setTime = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const fillNote = (text = "Forgot to clock out") => userEvent.type(screen.getByLabelText("Note"), text);
const submit = () => userEvent.click(screen.getByRole("button", { name: "Request" }));

beforeEach(() => {
  mutate.mockReset();
  onClose.mockReset();
});

describe("RegularizeDialog", () => {
  it("renders nothing when there is no target", () => {
    renderDialog({ target: null });
    expect(screen.queryByText("Request Attendance Regularization")).not.toBeInTheDocument();
  });

  it("defaults the first log to the shift timings and shows the date and balance", () => {
    renderDialog();
    expect(clockIns()[0]).toHaveValue("09:00");
    expect(clockOuts()[0]).toHaveValue("18:00");
    expect(screen.getByText("27 Oct 2026")).toBeInTheDocument();
    expect(screen.getByText("09:00 AM - 06:00 PM")).toBeInTheDocument();
    expect(screen.getByText(/2 requests/)).toBeInTheDocument();
    expect(screen.getByText(/of 3 this month/)).toBeInTheDocument();
  });

  it("falls back to 09:00-18:00 without a shift", () => {
    renderDialog({ target: { date: "2026-10-27" } });
    expect(clockIns()[0]).toHaveValue("09:00");
    expect(clockOuts()[0]).toHaveValue("18:00");
  });

  it("sends the entries in the company offset with a trimmed reason", async () => {
    renderDialog();
    await fillNote("  Forgot to clock out  ");
    await submit();
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0]).toEqual({
      date: "2026-10-27",
      entries: [{ clockIn: "2026-10-27T09:00:00+05:30", clockOut: "2026-10-27T18:00:00+05:30" }],
      reason: "Forgot to clock out",
    });
  });

  it("closes after a successful request", async () => {
    renderDialog();
    await fillNote();
    await submit();
    const options = mutate.mock.calls[0][1] as { onSuccess: () => void };
    options.onSuccess();
    expect(onClose).toHaveBeenCalled();
  });

  it("rejects a clock-out that is not after clock-in", async () => {
    renderDialog();
    setTime(clockOuts()[0], "08:00");
    await fillNote();
    await submit();
    expect(screen.getByText("Clock-out must be after clock-in in every log")).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("rejects overlapping logs", async () => {
    renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "+ Add Log" }));
    setTime(clockIns()[1], "17:00");
    setTime(clockOuts()[1], "19:00");
    await fillNote();
    await submit();
    expect(screen.getByText("Logs must not overlap each other")).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("adds a log that starts where the last one ended, and sends logs sorted", async () => {
    renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "+ Add Log" }));
    expect(clockIns()[1]).toHaveValue("18:00");
    setTime(clockOuts()[1], "20:00");
    setTime(clockIns()[0], "13:00");
    setTime(clockOuts()[0], "17:00");
    setTime(clockIns()[1], "09:00");
    setTime(clockOuts()[1], "12:00");
    await fillNote();
    await submit();
    expect(mutate.mock.calls[0][0].entries.map((e: { clockIn: string }) => e.clockIn)).toEqual([
      "2026-10-27T09:00:00+05:30",
      "2026-10-27T13:00:00+05:30",
    ]);
  });

  it("limits the number of logs to 10", async () => {
    renderDialog();
    const add = screen.getByRole("button", { name: "+ Add Log" });
    for (let i = 0; i < 9; i++) await userEvent.click(add);
    expect(clockIns()).toHaveLength(10);
    expect(add).toBeDisabled();
  });

  it("cannot remove the last remaining log", async () => {
    renderDialog();
    expect(screen.getByRole("button", { name: "Remove log" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "+ Add Log" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Remove log" })[1]);
    expect(clockIns()).toHaveLength(1);
  });

  it("blocks the request when the monthly balance is used up", () => {
    renderDialog({ balance: { limit: 3, used: 3, remaining: 0 } });
    expect(screen.getByText(/used all your regularization requests/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request" })).toBeDisabled();
  });

  it("disables the button while requesting", () => {
    renderDialog({ request: { isPending: true } });
    expect(screen.getByRole("button", { name: "Requesting..." })).toBeDisabled();
  });

  it("shows the server's error", () => {
    renderDialog({ request: { isError: true, error: new Error("Already requested for this date") } });
    expect(screen.getByText("Already requested for this date")).toBeInTheDocument();
  });

  it("requires a note of at least 5 characters", () => {
    renderDialog();
    const note = screen.getByLabelText("Note");
    expect(note).toBeRequired();
    expect(note).toHaveAttribute("minlength", "5");
    expect(note).toHaveAttribute("maxlength", "500");
  });

  it("cancels via the footer button", async () => {
    renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
  });
});
