import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmployeeFinance } from "@/hooks/finances/useEmployeeFinance";
import { salaryFixture, summaryFixture, payslipFixture } from "./fixtures";

const state = vi.hoisted(() => ({
  role: "HR" as string | null,
  finance: { data: undefined, isLoading: false, error: null, refetch: vi.fn() } as {
    data: unknown; isLoading: boolean; error: Error | null; refetch: () => void;
  },
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "e2" }), notFound: state.notFound }));
vi.mock("@/hooks/auth/useMe", () => ({ useMe: () => ({ data: state.role ? { role: state.role } : undefined }) }));
vi.mock("@/hooks/employees/useEmployees", () => ({
  useEmployee: () => ({ data: { id: "e2", firstName: "Alex", lastName: "Doe" } }),
}));
vi.mock("@/hooks/finances/useEmployeeFinance", () => ({
  useEmployeeFinance: () => state.finance,
  useSetPayrollProfile: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
  useSetIdentityDocument: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
  useAddSalaryRevision: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
  useRemoveSalaryRevision: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
  usePublishPayslip: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
  useDeletePayslip: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
}));

import EmployeePayrollPage from "@/app/(protected)/(org)/employees/[id]/payroll/page";

const finance: EmployeeFinance = {
  payrollProfile: null,
  identityDocuments: summaryFixture.identityDocuments,
  revisions: salaryFixture.revisions,
  payslips: [payslipFixture(11)],
};

beforeEach(() => {
  state.role = "HR";
  state.notFound.mockClear();
  state.finance = { data: finance, isLoading: false, error: null, refetch: vi.fn() };
});

describe("Employee payroll page", () => {
  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("is available to %s", (role) => {
    state.role = role;
    render(<EmployeePayrollPage />);
    expect(screen.getByRole("heading", { name: "Alex Doe · Payroll" })).toBeInTheDocument();
  });

  it.each(["EMPLOYEE", "MANAGER"])("is a 404 for %s", (role) => {
    state.role = role;
    expect(() => render(<EmployeePayrollPage />)).toThrow("NEXT_NOT_FOUND");
    expect(state.notFound).toHaveBeenCalled();
  });

  it("links back to the employee", () => {
    render(<EmployeePayrollPage />);
    expect(screen.getByRole("link", { name: /back to employee/i })).toHaveAttribute("href", "/employees/e2");
  });

  it("shows a loading state", () => {
    state.finance = { data: undefined, isLoading: true, error: null, refetch: vi.fn() };
    render(<EmployeePayrollPage />);
    expect(screen.getByRole("status", { name: "Loading payroll data" })).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("shows the error and retries", async () => {
    const refetch = vi.fn();
    state.finance = { data: undefined, isLoading: false, error: new Error("Forbidden"), refetch };
    render(<EmployeePayrollPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Forbidden");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("has four sections and opens on the payroll profile", () => {
    render(<EmployeePayrollPage />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Payroll profile", "Identity", "Salary", "Payslips"]);
    expect(screen.getByRole("tab", { name: "Payroll profile" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Save payroll profile" })).toBeInTheDocument();
  });

  it.each([
    ["Identity", /Identity documents/],
    ["Salary", /Each revision applies from/],
    ["Payslips", /Published payslips are visible/],
  ])("switches to %s", async (tab, text) => {
    render(<EmployeePayrollPage />);
    await userEvent.click(screen.getByRole("tab", { name: tab }));
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save payroll profile" })).not.toBeInTheDocument();
  });
});
