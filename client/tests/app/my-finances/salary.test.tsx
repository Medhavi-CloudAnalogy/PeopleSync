import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MySalary } from "@/hooks/finances/useFinances";
import { salaryFixture } from "./fixtures";

const state = vi.hoisted(() => ({
  value: { data: undefined, isLoading: false, error: null, refetch: vi.fn() } as {
    data: unknown; isLoading: boolean; error: Error | null; refetch: () => void;
  },
}));
vi.mock("@/hooks/finances/useFinances", () => ({ useMySalary: () => state.value }));

import MySalaryPage from "@/app/(protected)/my-finances/my-pay/salary/page";

const show = (data: MySalary) => {
  state.value = { data, isLoading: false, error: null, refetch: vi.fn() };
};

beforeEach(() => show(salaryFixture));

describe("My Salary page", () => {
  it("shows a loading state", () => {
    state.value = { data: undefined, isLoading: true, error: null, refetch: vi.fn() };
    render(<MySalaryPage />);
    expect(screen.getByRole("status", { name: "Loading salary" })).toBeInTheDocument();
  });

  it("shows the error and retries", async () => {
    const refetch = vi.fn();
    state.value = { data: undefined, isLoading: false, error: new Error("boom"), refetch };
    render(<MySalaryPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("boom");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows current compensation and the pay cycle", () => {
    render(<MySalaryPage />);
    expect(screen.getByText("INR 3,50,000 / Annum")).toBeInTheDocument();
    expect(screen.getByText("Monthly")).toBeInTheDocument();
  });

  it("shows 'Not set' when there is no current compensation", () => {
    show({ ...salaryFixture, currentAnnualCompensation: null, revisions: [] });
    render(<MySalaryPage />);
    expect(screen.getByText("Not set")).toBeInTheDocument();
    expect(screen.getByText("No salary revisions yet")).toBeInTheDocument();
  });

  it.each([
    ["NEW", "New"],
    ["OLD", "Old"],
  ] as const)("names the %s tax regime", (regime, label) => {
    show({ ...salaryFixture, taxRegime: regime });
    render(<MySalaryPage />);
    expect(screen.getByText(`Your Income and tax liability is being computed as per ${label} Tax Regime.`)).toBeInTheDocument();
  });

  it("lists revisions with their dates and marks only the current one", () => {
    render(<MySalaryPage />);
    expect(screen.getAllByRole("heading", { name: "Salary Revision" })).toHaveLength(2);
    expect(screen.getByText("Effective 09 Aug 2026")).toBeInTheDocument();
    expect(screen.getByText("Effective 09 Feb 2026")).toBeInTheDocument();
    expect(screen.getAllByText("Current")).toHaveLength(1);
    // regular salary and total both read INR 2,07,456
    expect(screen.getAllByText("INR 2,07,456", { selector: "div" })).toHaveLength(2);
  });

  it("keeps the breakdown hidden until asked", () => {
    render(<MySalaryPage />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "View Salary Breakdown" })).toHaveLength(2);
  });

  it("expands a breakdown with monthly and annual amounts, then collapses it", async () => {
    render(<MySalaryPage />);
    await userEvent.click(screen.getAllByRole("button", { name: "View Salary Breakdown" })[0]);

    const table = screen.getByRole("table");
    const hra = within(table).getByRole("row", { name: /HRA/ });
    expect(within(hra).getByText("INR 7,292")).toBeInTheDocument(); // 87,500 / 12, rounded
    expect(within(hra).getByText("INR 87,500")).toBeInTheDocument();
    const total = within(table).getByRole("row", { name: /Total/ });
    expect(within(total).getByText("INR 3,50,000")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Hide Salary Breakdown" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("opens the breakdown from the chevron too, for one revision only", async () => {
    render(<MySalaryPage />);
    await userEvent.click(screen.getAllByRole("button", { name: "Show salary breakdown" })[1]);
    const tables = screen.getAllByRole("table");
    expect(tables).toHaveLength(1);
    // the single component row and the total row
    expect(within(tables[0]).getAllByText("INR 2,07,456", { selector: "td" })).toHaveLength(2);
    expect(within(tables[0]).getAllByText("INR 17,288", { selector: "td" })).toHaveLength(2);
  });
});
