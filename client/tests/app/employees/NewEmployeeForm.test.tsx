import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const h = vi.hoisted(() => ({
  useCreateEmployee: vi.fn(),
  useEmployees: vi.fn(),
  useDepartments: vi.fn(),
  useDesignations: vi.fn(),
  useLocations: vi.fn(),
  useTeams: vi.fn(),
}));
vi.mock("@/hooks/employees/useEmployees", () => ({ useCreateEmployee: h.useCreateEmployee, useEmployees: h.useEmployees }));
vi.mock("@/hooks/organization/useDepartments", () => ({ useDepartments: h.useDepartments }));
vi.mock("@/hooks/organization/useDesignations", () => ({ useDesignations: h.useDesignations }));
vi.mock("@/hooks/organization/useLocations", () => ({ useLocations: h.useLocations }));
vi.mock("@/hooks/organization/useTeams", () => ({ useTeams: h.useTeams }));

import NewEmployeeForm from "@/app/(protected)/(org)/employees/new/NewEmployeeForm";

const mutate = vi.fn();
const list = (items: unknown[]) => ({ data: { items }, isLoading: false });

function renderForm(opts: { create?: Record<string, unknown>; teams?: unknown } = {}) {
  mutate.mockReset();
  h.useCreateEmployee.mockReturnValue({ mutate, isPending: false, isError: false, error: null, ...opts.create });
  h.useDepartments.mockReturnValue(list([{ id: "d1", name: "Engineering" }]));
  h.useDesignations.mockReturnValue(list([{ id: "g1", title: "Developer" }]));
  h.useLocations.mockReturnValue(list([{ id: "l1", name: "Pune" }]));
  h.useEmployees.mockReturnValue(list([{ id: "m1", firstName: "Meera", lastName: "Iyer", employeeCode: "E-9" }]));
  h.useTeams.mockReturnValue(opts.teams ?? list([{ id: "t1", name: "Core" }]));
  return render(<NewEmployeeForm />);
}

const fillRequired = async () => {
  await userEvent.type(screen.getByLabelText("First name"), "Asha");
  await userEvent.type(screen.getByLabelText("Last name"), "Rao");
  await userEvent.type(screen.getByLabelText("Work email"), "asha@acme.com");
  await userEvent.selectOptions(screen.getByLabelText("Department"), "d1");
  await userEvent.selectOptions(screen.getByLabelText("Designation"), "g1");
  await userEvent.selectOptions(screen.getByLabelText("Location"), "l1");
  fireEvent.change(screen.getByLabelText("Joining date"), { target: { value: "2026-10-01" } });
};
const submit = () => userEvent.click(screen.getByRole("button", { name: "Create employee" }));

beforeEach(() => push.mockReset());

describe("NewEmployeeForm", () => {
  it("marks the required fields", () => {
    renderForm();
    for (const label of ["First name", "Last name", "Work email", "Department", "Designation", "Location", "Joining date"]) {
      expect(screen.getByLabelText(label)).toBeRequired();
    }
    for (const label of ["Phone", "Personal email", "Probation ends (optional)"]) {
      expect(screen.getByLabelText(label)).not.toBeRequired();
    }
  });

  it("does not submit until the required fields are filled", async () => {
    renderForm();
    await submit();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("submits the required fields and leaves blank optional ones out", async () => {
    renderForm();
    await fillRequired();
    await submit();
    expect(mutate).toHaveBeenCalledTimes(1);
    const input = mutate.mock.calls[0][0];
    expect(input).toMatchObject({
      firstName: "Asha",
      lastName: "Rao",
      email: "asha@acme.com",
      departmentId: "d1",
      designationId: "g1",
      locationId: "l1",
      joinedAt: "2026-10-01",
      employmentType: "FULL_TIME",
    });
    for (const key of ["phone", "personalEmail", "dateOfBirth", "teamId", "managerId", "probationEndsAt"]) {
      expect(input[key]).toBeUndefined();
    }
  });

  it("goes to the employees list after creating", async () => {
    renderForm();
    await fillRequired();
    await submit();
    const options = mutate.mock.calls[0][1] as { onSuccess: () => void };
    options.onSuccess();
    expect(push).toHaveBeenCalledWith("/employees");
  });

  it("stays on the form when creating fails", () => {
    renderForm({ create: { isError: true, error: new Error("Email already in use") } });
    expect(screen.getByText("Email already in use")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("disables the button while saving", () => {
    renderForm({ create: { isPending: true } });
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  });
});

describe("team choices", () => {
  it("is disabled until a department is picked", () => {
    renderForm();
    expect(screen.getByLabelText("Team (optional)")).toBeDisabled();
    expect(screen.getByText("Select a department first")).toBeInTheDocument();
  });

  it("loads teams for the chosen department", async () => {
    renderForm();
    await userEvent.selectOptions(screen.getByLabelText("Department"), "d1");
    expect(screen.getByLabelText("Team (optional)")).toBeEnabled();
    expect(h.useTeams).toHaveBeenLastCalledWith({ pageSize: 100, departmentId: "d1" });
    expect(screen.getByRole("option", { name: "Core" })).toBeInTheDocument();
  });

  it("clears the chosen team when the department changes", async () => {
    h.useDepartments.mockReturnValue(list([{ id: "d1", name: "Engineering" }, { id: "d2", name: "Sales" }]));
    renderForm();
    h.useDepartments.mockReturnValue(list([{ id: "d1", name: "Engineering" }, { id: "d2", name: "Sales" }]));
    await userEvent.selectOptions(screen.getByLabelText("Department"), "d1");
    await userEvent.selectOptions(screen.getByLabelText("Team (optional)"), "t1");
    expect(screen.getByLabelText("Team (optional)")).toHaveValue("t1");
    await userEvent.selectOptions(screen.getByLabelText("Department"), "d2");
    expect(screen.getByLabelText("Team (optional)")).toHaveValue("");
  });

  it("explains an empty department", async () => {
    renderForm({ teams: list([]) });
    await userEvent.selectOptions(screen.getByLabelText("Department"), "d1");
    expect(screen.getByText("No teams in this department")).toBeInTheDocument();
  });

  it("shows a loading hint while teams load", async () => {
    renderForm({ teams: { data: undefined, isLoading: true } });
    await userEvent.selectOptions(screen.getByLabelText("Department"), "d1");
    expect(screen.getByText("Loading teams...")).toBeInTheDocument();
  });
});
