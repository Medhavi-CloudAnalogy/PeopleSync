import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/me/performance/objectives" }));
vi.mock("@/hooks/auth/useMe", () => ({ useMe: () => ({ data: { role: "EMPLOYEE" } }) }));

import PerformanceLayout from "@/app/(protected)/me/performance/layout";

describe("PerformanceLayout", () => {
  it("shows only Objectives and Feedback", () => {
    render(<PerformanceLayout><div>Performance content</div></PerformanceLayout>);

    expect(screen.getByRole("link", { name: "Objectives" })).toHaveAttribute("href", "/me/performance/objectives");
    expect(screen.getByRole("link", { name: "Feedback" })).toHaveAttribute("href", "/me/performance/feedback");
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Objectives" })).toHaveAttribute("aria-current", "page");
  });
});
