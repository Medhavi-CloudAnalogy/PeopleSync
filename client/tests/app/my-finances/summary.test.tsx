import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FinanceSummary } from "@/hooks/finances/useFinances";
import { summaryFixture } from "./fixtures";

const state = vi.hoisted(() => ({
  value: { data: undefined, isLoading: false, error: null, refetch: vi.fn() } as {
    data: unknown; isLoading: boolean; error: Error | null; refetch: () => void;
  },
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/hooks/finances/useFinances", () => ({ useMyFinanceSummary: () => state.value }));

import FinancesSummaryPage from "@/app/(protected)/my-finances/summary/page";

const show = (data: FinanceSummary) => {
  state.value = { data, isLoading: false, error: null, refetch: vi.fn() };
};

beforeEach(() => show(summaryFixture));

describe("Finances summary page", () => {
  it("shows a loading state", () => {
    state.value = { data: undefined, isLoading: true, error: null, refetch: vi.fn() };
    render(<FinancesSummaryPage />);
    expect(screen.getByRole("status", { name: "Loading finance summary" })).toBeInTheDocument();
  });

  it("shows the error and retries", async () => {
    const refetch = vi.fn();
    state.value = { data: undefined, isLoading: false, error: new Error("No employee profile is linked"), refetch };
    render(<FinancesSummaryPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("No employee profile is linked");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows the last payroll cycle and links to the payslip", () => {
    render(<FinancesSummaryPage />);
    expect(screen.getByText("Nov 2026 (01 Nov - 30 Nov)")).toBeInTheDocument();
    expect(screen.getByText("1.5")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View payslip" })).toHaveAttribute("href", "/my-finances/my-pay/payslips");
  });

  it("says so when no payroll cycle has been processed", () => {
    show({ ...summaryFixture, lastPayrollCycle: null });
    render(<FinancesSummaryPage />);
    expect(screen.getByText(/no payroll cycle has been processed/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View payslip" })).not.toBeInTheDocument();
  });

  it("shows payment information", () => {
    render(<FinancesSummaryPage />);
    const card = screen.getByRole("heading", { name: "Payment Information" }).closest("section")!;
    for (const text of ["Bank Transfer", "Demo Bank", "123456789012", "ABCD0123456", "Alex Doe", "Noida"]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
  });

  it("shows em dashes and N/A for missing payment details", () => {
    show({ ...summaryFixture, payment: { mode: "CASH", bankName: null, accountNumber: null, ifsc: null, accountHolder: null, branch: null } });
    render(<FinancesSummaryPage />);
    const card = screen.getByRole("heading", { name: "Payment Information" }).closest("section")!;
    expect(within(card).getByText("Cash")).toBeInTheDocument();
    expect(within(card).getByText("N/A")).toBeInTheDocument();
    expect(within(card).getAllByText("—")).toHaveLength(4);
  });

  it("shows statutory details when PF and ESI apply", () => {
    render(<FinancesSummaryPage />);
    const card = screen.getByRole("heading", { name: "Statutory Information" }).closest("section")!;
    for (const text of ["Enabled", "PF-NUMBER-1", "100000000001", "09 Feb 2026", "Eligible", "ESI-1", "Disabled"]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
  });

  it("hides PF and ESI numbers when they do not apply", () => {
    show({
      ...summaryFixture,
      statutory: {
        pf: { enabled: false, number: "SECRET-PF", uan: null, joinedAt: null, accountName: null },
        esi: { eligible: false, number: "SECRET-ESI" },
        lwf: { enabled: true },
      },
    });
    render(<FinancesSummaryPage />);
    expect(screen.getByText("Not eligible")).toBeInTheDocument();
    expect(screen.queryByText("SECRET-PF")).not.toBeInTheDocument();
    expect(screen.queryByText("SECRET-ESI")).not.toBeInTheDocument();
    expect(screen.queryByText("PF number")).not.toBeInTheDocument();
  });

  describe("identity information", () => {
    it("lists each document with its heading, verification badge and details", () => {
      render(<FinancesSummaryPage />);
      const card = screen.getByRole("heading", { name: "Identity Information" }).closest("section")!;
      expect(within(card).getByText("PAN Card")).toBeInTheDocument();
      expect(within(card).getByText("Aadhaar Card")).toBeInTheDocument();
      expect(within(card).getByText("Photo ID")).toBeInTheDocument();
      expect(within(card).getAllByText("Verified")).toHaveLength(1); // the Aadhaar is unverified
      expect(within(card).getByText("RAY DOE")).toBeInTheDocument();
      expect(within(card).getByText("908, Urban Park")).toBeInTheDocument();
      expect(within(card).getByText("Male")).toBeInTheDocument();
      expect(within(card).getAllByText("17 Jan 2000")).toHaveLength(2);
      expect(within(card).getByText("Not Available")).toBeInTheDocument();
    });

    it("shows the file count only when there are files", () => {
      render(<FinancesSummaryPage />);
      expect(screen.getAllByText("1 file(s)")).toHaveLength(1);
    });

    it("masks numbers until the eye is clicked, then hides them again", async () => {
      render(<FinancesSummaryPage />);
      expect(screen.getByText("XXXXXX234F")).toBeInTheDocument();
      expect(screen.queryByText("ABCDE1234F")).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Show PAN" }));
      expect(screen.getByText("ABCDE1234F")).toBeInTheDocument();
      expect(screen.queryByText("XXXXXX234F")).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Hide PAN" }));
      expect(screen.getByText("XXXXXX234F")).toBeInTheDocument();
    });

    it("reveals only the document whose eye was clicked", async () => {
      render(<FinancesSummaryPage />);
      await userEvent.click(screen.getByRole("button", { name: "Show Aadhaar number" }));
      expect(screen.getByText("234567899669")).toBeInTheDocument();
      expect(screen.getByText("XXXXXX234F")).toBeInTheDocument();
    });

    it("offers no reveal button when the full number is not available", () => {
      show({ ...summaryFixture, identityDocuments: [{ ...summaryFixture.identityDocuments[0], fullNumber: null }] });
      render(<FinancesSummaryPage />);
      expect(screen.getByText("XXXXXX234F")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /show pan/i })).not.toBeInTheDocument();
    });

    it("says so when there are no documents", () => {
      show({ ...summaryFixture, identityDocuments: [] });
      render(<FinancesSummaryPage />);
      expect(screen.getByText(/no identity documents/i)).toBeInTheDocument();
    });
  });
});
