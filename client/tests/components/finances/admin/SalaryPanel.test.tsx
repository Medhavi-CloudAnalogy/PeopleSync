import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { salaryFixture } from "../../../app/my-finances/fixtures";
import { newMutation, resetMutation, succeedOnMutate } from "./helpers";

const m = vi.hoisted(() => ({ add: undefined as unknown, remove: undefined as unknown, toast: { success: vi.fn() } }));
const add = newMutation();
const remove = newMutation();
m.add = add;
m.remove = remove;

vi.mock("sonner", () => ({ toast: m.toast }));
vi.mock("@/hooks/finances/useEmployeeFinance", () => ({
  useAddSalaryRevision: () => m.add,
  useRemoveSalaryRevision: () => m.remove,
}));

import SalaryPanel from "@/components/finances/admin/SalaryPanel";

beforeEach(() => {
  resetMutation(add);
  resetMutation(remove);
  m.toast.success.mockReset();
});

describe("SalaryPanel", () => {
  it("says when there are no revisions", () => {
    render(<SalaryPanel employeeId="e2" revisions={[]} />);
    expect(screen.getByText("No salary revisions on file.")).toBeInTheDocument();
  });

  it("lists each revision with its components and flags the current one", () => {
    render(<SalaryPanel employeeId="e2" revisions={salaryFixture.revisions} />);
    const current = screen.getByRole("region", { name: "Revision effective 09 Aug 2026" });
    expect(within(current).getByText("Current")).toBeInTheDocument();
    expect(within(current).getByText("INR 3,50,000 / annum")).toBeInTheDocument();
    expect(within(current).getByText("Special Allowance")).toBeInTheDocument();
    const older = screen.getByRole("region", { name: "Revision effective 09 Feb 2026" });
    expect(within(older).queryByText("Current")).not.toBeInTheDocument();
  });

  describe("adding a revision", () => {
    it("starts with the usual components and a zero total", async () => {
      render(<SalaryPanel employeeId="e2" revisions={[]} />);
      await userEvent.click(screen.getByRole("button", { name: "Add revision" }));

      expect(screen.getByLabelText("Components name 1")).toHaveValue("Basic");
      expect(screen.getByLabelText("Components name 2")).toHaveValue("HRA");
      expect(screen.getByLabelText("Components name 3")).toHaveValue("Special Allowance");
      expect(screen.getByText("INR 0")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Add revision", hidden: false })).toBeInTheDocument();
    });

    it("keeps the running total in step and submits only filled rows", async () => {
      const user = userEvent.setup();
      render(<SalaryPanel employeeId="e2" revisions={[]} />);
      await user.click(screen.getByRole("button", { name: "Add revision" }));
      const dialog = screen.getByRole("dialog");

      await user.type(within(dialog).getByLabelText("Effective from"), "2026-08-09");
      await user.type(within(dialog).getByLabelText("Components annual amount 1"), "175000");
      await user.type(within(dialog).getByLabelText("Components annual amount 2"), "87500.5");
      // third row stays blank, so it is dropped
      await user.clear(within(dialog).getByLabelText("Components name 3"));

      expect(within(dialog).getByText("INR 2,62,500.5")).toBeInTheDocument();
      await user.click(within(dialog).getByRole("button", { name: "Add revision" }));

      expect(add.mutate.mock.calls[0][0]).toEqual({
        effectiveFrom: "2026-08-09",
        components: [{ name: "Basic", annualAmount: 175000 }, { name: "HRA", annualAmount: 87500.5 }],
      });
    });

    it("lets HR add and remove component rows", async () => {
      const user = userEvent.setup();
      render(<SalaryPanel employeeId="e2" revisions={[]} />);
      await user.click(screen.getByRole("button", { name: "Add revision" }));
      await user.click(screen.getByRole("button", { name: "Add component" }));
      expect(screen.getByLabelText("Components name 4")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Remove Components row 1" }));
      expect(screen.getByLabelText("Components name 1")).toHaveValue("HRA");
    });

    it("blocks submitting with nothing filled in", async () => {
      const user = userEvent.setup();
      render(<SalaryPanel employeeId="e2" revisions={[]} />);
      await user.click(screen.getByRole("button", { name: "Add revision" }));
      const dialog = screen.getByRole("dialog");
      for (const n of [1, 2, 3]) await user.clear(within(dialog).getByLabelText(`Components name ${n}`));
      expect(within(dialog).getByRole("button", { name: "Add revision" })).toBeDisabled();
    });

    it("closes and confirms on success", async () => {
      succeedOnMutate(add);
      const user = userEvent.setup();
      render(<SalaryPanel employeeId="e2" revisions={[]} />);
      await user.click(screen.getByRole("button", { name: "Add revision" }));
      await user.type(screen.getByLabelText("Effective from"), "2026-08-09");
      await user.type(screen.getByLabelText("Components annual amount 1"), "100");
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add revision" }));

      expect(m.toast.success).toHaveBeenCalledWith("Salary revision added.");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("shows the server's error", async () => {
      add.error = new Error("A salary revision already exists for that date");
      render(<SalaryPanel employeeId="e2" revisions={[]} />);
      await userEvent.click(screen.getByRole("button", { name: "Add revision" }));
      expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent(/already exists/);
    });
  });

  describe("removing a revision", () => {
    it("asks before removing, and cancelling does nothing", async () => {
      const user = userEvent.setup();
      render(<SalaryPanel employeeId="e2" revisions={salaryFixture.revisions} />);
      await user.click(screen.getByRole("button", { name: "Remove revision effective 09 Feb 2026" }));

      expect(screen.getByText(/Remove the revision effective 09 Feb 2026/)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(remove.mutate).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("removes the chosen revision once confirmed", async () => {
      succeedOnMutate(remove);
      const user = userEvent.setup();
      render(<SalaryPanel employeeId="e2" revisions={salaryFixture.revisions} />);
      await user.click(screen.getByRole("button", { name: "Remove revision effective 09 Feb 2026" }));
      await user.click(screen.getByRole("button", { name: "Remove revision" }));

      expect(remove.mutate.mock.calls[0][0]).toBe("r1");
      expect(m.toast.success).toHaveBeenCalledWith("Salary revision removed.");
    });
  });
});
