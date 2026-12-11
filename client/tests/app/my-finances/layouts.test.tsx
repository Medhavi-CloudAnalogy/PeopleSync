import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/my-finances/summary", redirect: vi.fn() }));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname, redirect: nav.redirect }));

import MyFinancesLayout from "@/app/(protected)/my-finances/layout";
import MyPayLayout from "@/app/(protected)/my-finances/my-pay/layout";
import MyFinancesIndexPage from "@/app/(protected)/my-finances/page";
import MyPayIndexPage from "@/app/(protected)/my-finances/my-pay/page";

beforeEach(() => nav.redirect.mockReset());

describe("MyFinancesLayout", () => {
  it("offers the Summary and My Pay tabs", () => {
    render(<MyFinancesLayout><p>content</p></MyFinancesLayout>);
    expect(screen.getByRole("link", { name: "SUMMARY" })).toHaveAttribute("href", "/my-finances/summary");
    expect(screen.getByRole("link", { name: "MY PAY" })).toHaveAttribute("href", "/my-finances/my-pay/salary");
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("marks Summary active on the summary page", () => {
    nav.pathname = "/my-finances/summary";
    render(<MyFinancesLayout>x</MyFinancesLayout>);
    expect(screen.getByRole("link", { name: "SUMMARY" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "MY PAY" })).not.toHaveAttribute("aria-current");
  });

  it.each(["/my-finances/my-pay/salary", "/my-finances/my-pay/payslips"])("marks My Pay active on %s", (path) => {
    nav.pathname = path;
    render(<MyFinancesLayout>x</MyFinancesLayout>);
    expect(screen.getByRole("link", { name: "MY PAY" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "SUMMARY" })).not.toHaveAttribute("aria-current");
  });
});

describe("MyPayLayout", () => {
  it("offers My Salary and Payslips", () => {
    nav.pathname = "/my-finances/my-pay/salary";
    render(<MyPayLayout><p>content</p></MyPayLayout>);
    expect(screen.getByRole("link", { name: "My Salary" })).toHaveAttribute("href", "/my-finances/my-pay/salary");
    expect(screen.getByRole("link", { name: "Payslips" })).toHaveAttribute("href", "/my-finances/my-pay/payslips");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("marks the tab for the current page", () => {
    nav.pathname = "/my-finances/my-pay/payslips";
    render(<MyPayLayout>x</MyPayLayout>);
    expect(screen.getByRole("link", { name: "Payslips" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "My Salary" })).not.toHaveAttribute("aria-current");
  });
});

describe("index redirects", () => {
  it("/my-finances goes to the summary", () => {
    MyFinancesIndexPage();
    expect(nav.redirect).toHaveBeenCalledWith("/my-finances/summary");
  });

  it("/my-finances/my-pay goes to My Salary", () => {
    MyPayIndexPage();
    expect(nav.redirect).toHaveBeenCalledWith("/my-finances/my-pay/salary");
  });
});
