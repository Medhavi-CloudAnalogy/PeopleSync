import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PayrollProfile } from "@/hooks/finances/useEmployeeFinance";
import { newMutation, resetMutation, succeedOnMutate } from "./helpers";

const m = vi.hoisted(() => ({ save: undefined as unknown, toast: { success: vi.fn() } }));
const save = newMutation();
m.save = save;

vi.mock("sonner", () => ({ toast: m.toast }));
vi.mock("@/hooks/finances/useEmployeeFinance", () => ({ useSetPayrollProfile: () => m.save }));

import PayrollProfilePanel, { toProfileInput } from "@/components/finances/admin/PayrollProfilePanel";

const profile: PayrollProfile = {
  id: "pp1", employeeId: "e2", paymentMode: "CASH", bankBranch: "Noida", payCycle: "WEEKLY", taxRegime: "OLD",
  pfEnabled: true, pfNumber: "PF-1", uan: "123456789012", pfJoinedAt: "2026-02-09", pfAccountName: "Alex Doe",
  esiEligible: true, esiNumber: "ESI-1", lwfEnabled: true,
};

beforeEach(() => {
  resetMutation(save);
  m.toast.success.mockReset();
});

describe("PayrollProfilePanel", () => {
  it("starts from sensible defaults when no profile exists", () => {
    render(<PayrollProfilePanel employeeId="e2" profile={null} />);
    expect(screen.getByLabelText("Payment mode")).toHaveValue("BANK_TRANSFER");
    expect(screen.getByLabelText("Pay cycle")).toHaveValue("MONTHLY");
    expect(screen.getByLabelText("Tax regime")).toHaveValue("NEW");
    expect(screen.getByLabelText("PF enabled")).not.toBeChecked();
    expect(screen.getByLabelText("ESI eligible")).not.toBeChecked();
    expect(screen.getByLabelText("PF number")).toHaveValue("");
  });

  it("pre-fills from the stored profile", () => {
    render(<PayrollProfilePanel employeeId="e2" profile={profile} />);
    expect(screen.getByLabelText("Payment mode")).toHaveValue("CASH");
    expect(screen.getByLabelText("Pay cycle")).toHaveValue("WEEKLY");
    expect(screen.getByLabelText("Tax regime")).toHaveValue("OLD");
    expect(screen.getByLabelText("Bank branch")).toHaveValue("Noida");
    expect(screen.getByLabelText("PF enabled")).toBeChecked();
    expect(screen.getByLabelText("PF number")).toHaveValue("PF-1");
    expect(screen.getByLabelText(/UAN/)).toHaveValue("123456789012");
    expect(screen.getByLabelText("PF join date")).toHaveValue("2026-02-09");
    expect(screen.getByLabelText("ESI number")).toHaveValue("ESI-1");
    expect(screen.getByLabelText("LWF enabled")).toBeChecked();
  });

  it("sends the edited values, turning blank text into null", async () => {
    const user = userEvent.setup();
    render(<PayrollProfilePanel employeeId="e2" profile={null} />);

    await user.selectOptions(screen.getByLabelText("Pay cycle"), "BIWEEKLY");
    await user.selectOptions(screen.getByLabelText("Tax regime"), "OLD");
    await user.click(screen.getByLabelText("PF enabled"));
    await user.type(screen.getByLabelText("PF number"), "  PF-9  ");
    await user.type(screen.getByLabelText(/UAN/), "123456789012");
    await user.click(screen.getByLabelText("ESI eligible"));
    await user.click(screen.getByRole("button", { name: "Save payroll profile" }));

    expect(save.mutate).toHaveBeenCalledTimes(1);
    expect(save.mutate.mock.calls[0][0]).toEqual({
      paymentMode: "BANK_TRANSFER", payCycle: "BIWEEKLY", taxRegime: "OLD", bankBranch: null,
      pfEnabled: true, pfNumber: "PF-9", uan: "123456789012", pfJoinedAt: null, pfAccountName: null,
      esiEligible: true, esiNumber: null, lwfEnabled: false,
    });
  });

  it("can clear a previously stored value", async () => {
    render(<PayrollProfilePanel employeeId="e2" profile={profile} />);
    await userEvent.clear(screen.getByLabelText("Bank branch"));
    await userEvent.click(screen.getByRole("button", { name: "Save payroll profile" }));
    expect(save.mutate.mock.calls[0][0]).toMatchObject({ bankBranch: null, pfNumber: "PF-1" });
  });

  it("confirms with a toast on success", async () => {
    succeedOnMutate(save);
    render(<PayrollProfilePanel employeeId="e2" profile={profile} />);
    await userEvent.click(screen.getByRole("button", { name: "Save payroll profile" }));
    expect(m.toast.success).toHaveBeenCalledWith("Payroll profile saved.");
  });

  it("shows the server's error", () => {
    save.error = new Error("UAN must be 12 digits");
    render(<PayrollProfilePanel employeeId="e2" profile={null} />);
    expect(screen.getByRole("alert")).toHaveTextContent("UAN must be 12 digits");
  });

  it("disables the button while saving", () => {
    save.isPending = true;
    render(<PayrollProfilePanel employeeId="e2" profile={null} />);
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  });
});

describe("toProfileInput", () => {
  it("trims text and nulls whitespace-only values", () => {
    const input = toProfileInput({
      paymentMode: "CHEQUE", payCycle: "MONTHLY", taxRegime: "NEW", bankBranch: "   ", pfEnabled: false,
      pfNumber: " X ", uan: "", pfJoinedAt: "", pfAccountName: "A", esiEligible: false, esiNumber: "", lwfEnabled: true,
    });
    expect(input).toMatchObject({ bankBranch: null, pfNumber: "X", uan: null, pfJoinedAt: null, pfAccountName: "A", lwfEnabled: true });
  });
});
