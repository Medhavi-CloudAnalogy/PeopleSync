import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FullPageSkeleton, ListSkeleton } from "@/components/common/LoadingSkeleton";

describe("LoadingSkeleton", () => {
  it("renders an accessible status with the requested number of rows", () => {
    const { container } = render(<ListSkeleton label="Loading teams" rows={3} />);
    expect(screen.getByRole("status", { name: "Loading teams" })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(3);
  });

  it("renders a full page placeholder with a label", () => {
    render(<FullPageSkeleton />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });
});
