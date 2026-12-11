import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payslip } from "@/hooks/finances/useFinances";
import { payslipFixture } from "./fixtures";

type Query<T> = { data: T | undefined; isLoading: boolean; error: Error | null; refetch: () => void };
const q = <T,>(data: T | undefined, over: Partial<Query<T>> = {}): Query<T> => ({
  data, isLoading: false, error: null, refetch: vi.fn(), ...over,
});

const state = vi.hoisted(() => ({
  years: undefined as unknown,
  slips: undefined as unknown,
  askedYears: [] as (number | undefined)[],
}));

vi.mock("@/hooks/finances/useFinances", () => ({
  useMyPayslipYears: () => state.years,
  useMyPayslips: (year: number | undefined) => {
    state.askedYears.push(year);
    return state.slips;
  },
}));

import PayslipsPage from "@/app/(protected)/my-finances/my-pay/payslips/page";

const nov = payslipFixture(11);
const oct = payslipFixture(10, { netPay: 19000, totalEarnings: 20750, details: { ...nov.details, designation: "Senior Developer" } });

beforeEach(() => {
  state.askedYears = [];
  state.years = q([2026, 2025]);
  state.slips = q<Payslip[]>([nov, oct]);
});
afterEach(() => vi.restoreAllMocks());

describe("Payslips page", () => {
  it("shows a loading state while years load", () => {
    state.years = q<number[]>(undefined, { isLoading: true });
    render(<PayslipsPage />);
    expect(screen.getByRole("status", { name: "Loading payslips" })).toBeInTheDocument();
  });

  it("shows the error and retries", async () => {
    const refetch = vi.fn();
    state.years = q<number[]>(undefined, { error: new Error("network down"), refetch });
    render(<PayslipsPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("network down");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("explains when no payslip has ever been published", () => {
    state.years = q<number[]>([]);
    render(<PayslipsPage />);
    expect(screen.getByText("No payslips yet")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("starts on the newest year and its newest payslip", () => {
    render(<PayslipsPage />);
    expect(state.askedYears.at(-1)).toBe(2026);
    expect(screen.getByRole("combobox")).toHaveValue("2026");
    expect(screen.getByRole("button", { name: "November 2026" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("article", { name: "Payslip November 2026" })).toBeInTheDocument();
  });

  it("renders the payslip with employee details, lines and net pay", () => {
    render(<PayslipsPage />);
    const slip = screen.getByRole("article", { name: "Payslip November 2026" });
    for (const text of [
      "Acme Ltd", "Alex Doe", "EMP-1", "09 Feb 2026", "Delivery Team", "Developer - I", "Demo Bank",
      "XXXXXXX9012", "XXXXXX234F", "Basic", "14,583.00", "PF Employee", "1,750.00", "Total Earnings (A)",
      "21,875.00", "20,125.00", "Twenty Thousand One Hundred Twenty Five Rupees Only",
    ]) {
      expect(within(slip).getAllByText(text).length).toBeGreaterThan(0);
    }
  });

  it("never shows a full account number or PAN", () => {
    render(<PayslipsPage />);
    expect(screen.queryByText(/123456789012/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ABCDE1234F/)).not.toBeInTheDocument();
  });

  it("switches payslip when another month is chosen", async () => {
    render(<PayslipsPage />);
    await userEvent.click(screen.getByRole("button", { name: "October 2026" }));
    expect(screen.getByRole("button", { name: "October 2026" })).toHaveAttribute("aria-current", "true");
    const slip = screen.getByRole("article", { name: "Payslip October 2026" });
    expect(within(slip).getByText("Senior Developer")).toBeInTheDocument();
    expect(within(slip).getAllByText("19,000.00").length).toBeGreaterThan(0);
  });

  it("asks for another year and resets to its newest payslip", async () => {
    render(<PayslipsPage />);
    await userEvent.click(screen.getByRole("button", { name: "October 2026" }));
    await userEvent.selectOptions(screen.getByRole("combobox"), "2025");
    expect(state.askedYears.at(-1)).toBe(2025);
    expect(screen.getByRole("button", { name: "November 2026" })).toHaveAttribute("aria-current", "true");
  });

  it("shows a loading state while a year's payslips load", () => {
    state.slips = q<Payslip[]>(undefined, { isLoading: true });
    render(<PayslipsPage />);
    expect(screen.getByRole("status", { name: "Loading payslips" })).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("shows an error for a year that fails to load and can retry", async () => {
    const refetch = vi.fn();
    state.slips = q<Payslip[]>(undefined, { error: new Error("year failed"), refetch });
    render(<PayslipsPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("year failed");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("explains an empty year and disables the bulk download", () => {
    state.slips = q<Payslip[]>([]);
    render(<PayslipsPage />);
    expect(screen.getByText("No payslips for this year")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /download payslips/i })).toBeDisabled();
  });

  describe("download", () => {
    let blobs: Blob[];
    let clicked: { download: string; href: string }[];

    beforeEach(() => {
      blobs = [];
      clicked = [];
      URL.createObjectURL = vi.fn((b: Blob) => {
        blobs.push(b);
        return "blob:payslip";
      });
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push({ download: this.download, href: this.href });
      });
    });

    it("downloads the selected payslip as an HTML file", async () => {
      render(<PayslipsPage />);
      await userEvent.click(screen.getByRole("button", { name: "Download Payslip" }));

      expect(clicked).toEqual([{ download: "Payslip-November-2026.html", href: "blob:payslip" }]);
      expect(blobs[0].type).toBe("text/html");
      expect(await blobs[0].text()).toContain("PAYSLIP NOVEMBER 2026");
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:payslip");
    });

    it("downloads whichever month is selected", async () => {
      render(<PayslipsPage />);
      await userEvent.click(screen.getByRole("button", { name: "October 2026" }));
      await userEvent.click(screen.getByRole("button", { name: "Download Payslip" }));
      expect(clicked[0].download).toBe("Payslip-October-2026.html");
    });

    it("the header link downloads the selected payslip too", async () => {
      render(<PayslipsPage />);
      await userEvent.click(screen.getByRole("button", { name: /download payslips/i }));
      expect(clicked[0].download).toBe("Payslip-November-2026.html");
    });
  });
});
