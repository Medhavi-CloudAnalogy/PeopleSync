import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IdentityDocument } from "@/hooks/finances/useFinances";
import { newMutation, resetMutation, succeedOnMutate } from "./helpers";

const m = vi.hoisted(() => ({ save: undefined as unknown, toast: { success: vi.fn() } }));
const save = newMutation();
m.save = save;

vi.mock("sonner", () => ({ toast: m.toast }));
vi.mock("@/hooks/finances/useEmployeeFinance", () => ({ useSetIdentityDocument: () => m.save }));

import IdentityPanel, { toIdentityInput } from "@/components/finances/admin/IdentityPanel";

const pan: IdentityDocument = {
  id: "pan", slot: "PAN", type: "PAN", maskedNumber: "XXXXXX234F", fullNumber: "ABCDE1234F", nameOnDocument: "ALEX DOE",
  dateOfBirth: "2000-01-17", parentName: "RAY DOE", address: null, gender: null, enrollmentNumber: null, fileCount: 0,
  verified: true, verifiedAt: "2026-02-10T00:00:00.000Z",
};
const photo: IdentityDocument = {
  id: "photo", slot: "PHOTO_ID", type: "AADHAAR", maskedNumber: "XXXX-XXXX-9669", fullNumber: "234567899669",
  nameOnDocument: "Alex Doe", dateOfBirth: null, parentName: null, address: "908 Urban Park", gender: "MALE",
  enrollmentNumber: "E-1", fileCount: 0, verified: false, verifiedAt: null,
};

const card = (name: string) => screen.getByRole("region", { name });

beforeEach(() => {
  resetMutation(save);
  m.toast.success.mockReset();
});

describe("IdentityPanel", () => {
  it("shows all three slots and says when one is empty", () => {
    render(<IdentityPanel employeeId="e2" documents={[pan]} />);
    expect(within(card("PAN card")).getByText("XXXXXX234F")).toBeInTheDocument();
    expect(within(card("PAN card")).getByText("Verified")).toBeInTheDocument();
    expect(within(card("Photo ID")).getByText("Not on file.")).toBeInTheDocument();
    expect(within(card("Address proof")).getByText("Not on file.")).toBeInTheDocument();
  });

  it("never prints a full number on the cards", () => {
    render(<IdentityPanel employeeId="e2" documents={[pan, photo]} />);
    expect(screen.queryByText("ABCDE1234F")).not.toBeInTheDocument();
    expect(screen.queryByText("234567899669")).not.toBeInTheDocument();
    expect(within(card("Photo ID")).getByText("Unverified")).toBeInTheDocument();
  });

  it("offers Add or Update depending on what is on file", () => {
    render(<IdentityPanel employeeId="e2" documents={[pan]} />);
    expect(within(card("PAN card")).getByRole("button", { name: "Update pan card" })).toBeInTheDocument();
    expect(within(card("Photo ID")).getByRole("button", { name: "Add photo id" })).toBeInTheDocument();
  });

  describe("PAN dialog", () => {
    it("pre-fills from the stored document and shows PAN-only fields", async () => {
      render(<IdentityPanel employeeId="e2" documents={[pan]} />);
      await userEvent.click(screen.getByRole("button", { name: "Update pan card" }));

      expect(screen.getByLabelText("PAN")).toHaveValue("ABCDE1234F");
      expect(screen.getByLabelText("Name on document")).toHaveValue("ALEX DOE");
      expect(screen.getByLabelText("Date of birth")).toHaveValue("2000-01-17");
      expect(screen.getByLabelText("Parent's name")).toHaveValue("RAY DOE");
      expect(screen.getByLabelText("Mark as verified")).toBeChecked();
      expect(screen.queryByLabelText("Address")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Gender")).not.toBeInTheDocument();
    });

    it("submits a new PAN for the PAN slot, unverified by default", async () => {
      const user = userEvent.setup();
      render(<IdentityPanel employeeId="e2" documents={[]} />);
      await user.click(screen.getByRole("button", { name: "Add pan card" }));
      await user.type(screen.getByLabelText("PAN"), "abcde1234f");
      await user.type(screen.getByLabelText("Name on document"), "Alex Doe");
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(save.mutate.mock.calls[0][0]).toEqual({
        slot: "PAN", type: "PAN", number: "abcde1234f", nameOnDocument: "Alex Doe", dateOfBirth: null,
        parentName: null, address: null, gender: null, enrollmentNumber: null, verified: false,
      });
    });

    it("closes and confirms after saving", async () => {
      succeedOnMutate(save);
      const user = userEvent.setup();
      render(<IdentityPanel employeeId="e2" documents={[pan]} />);
      await user.click(screen.getByRole("button", { name: "Update pan card" }));
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(m.toast.success).toHaveBeenCalledWith("PAN card saved.");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("stays open and shows the error when saving fails", async () => {
      save.error = new Error("Invalid PAN");
      const user = userEvent.setup();
      render(<IdentityPanel employeeId="e2" documents={[pan]} />);
      await user.click(screen.getByRole("button", { name: "Update pan card" }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent("Invalid PAN");
    });
  });

  describe("Aadhaar dialogs", () => {
    it("shows Aadhaar fields instead of the parent's name", async () => {
      render(<IdentityPanel employeeId="e2" documents={[photo]} />);
      await userEvent.click(screen.getByRole("button", { name: "Update photo id" }));

      expect(screen.getByLabelText("Aadhaar number")).toHaveValue("234567899669");
      expect(screen.getByLabelText("Enrollment number")).toHaveValue("E-1");
      expect(screen.getByLabelText("Address")).toHaveValue("908 Urban Park");
      expect(screen.getByLabelText("Gender")).toHaveValue("MALE");
      expect(screen.queryByLabelText("Parent's name")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Mark as verified")).not.toBeChecked();
    });

    it("submits an Aadhaar for the address proof slot with verification", async () => {
      const user = userEvent.setup();
      render(<IdentityPanel employeeId="e2" documents={[]} />);
      await user.click(screen.getByRole("button", { name: "Add address proof" }));
      await user.type(screen.getByLabelText("Aadhaar number"), "2345-6789-0123");
      await user.type(screen.getByLabelText("Name on document"), "Alex Doe");
      await user.type(screen.getByLabelText("Address"), "1 Main St");
      await user.selectOptions(screen.getByLabelText("Gender"), "FEMALE");
      await user.click(screen.getByLabelText("Mark as verified"));
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(save.mutate.mock.calls[0][0]).toEqual({
        slot: "ADDRESS_PROOF", type: "AADHAAR", number: "2345-6789-0123", nameOnDocument: "Alex Doe", dateOfBirth: null,
        parentName: null, address: "1 Main St", gender: "FEMALE", enrollmentNumber: null, verified: true,
      });
    });
  });
});

describe("toIdentityInput", () => {
  const form = {
    number: "N", nameOnDocument: "Name", dateOfBirth: "", parentName: " Parent ", address: " Addr ", gender: "" as const,
    enrollmentNumber: " E ", verified: false,
  };

  it("keeps only PAN fields for a PAN", () => {
    expect(toIdentityInput("PAN", "PAN", form)).toMatchObject({ parentName: "Parent", address: null, gender: null, enrollmentNumber: null });
  });
  it("keeps only Aadhaar fields for an Aadhaar", () => {
    expect(toIdentityInput("PHOTO_ID", "AADHAAR", form)).toMatchObject({ parentName: null, address: "Addr", gender: null, enrollmentNumber: "E" });
  });
});
