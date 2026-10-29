import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BalanceDonut } from "@/components/leave/BalanceDonut";

const base = { value: "7.5", available: "7.5 days", consumed: "2.5 days" };

describe("BalanceDonut", () => {
  it("describes the gauge for assistive tech", () => {
    render(<BalanceDonut {...base} ratio={0.75} />);
    expect(screen.getByRole("img", { name: "Available: 7.5 days; Consumed: 2.5 days" })).toBeInTheDocument();
    expect(screen.getByText("7.5")).toBeInTheDocument();
    expect(screen.getByText("Available")).toBeInTheDocument();
  });

  it("uses a custom label", () => {
    render(<BalanceDonut {...base} label="Remaining" />);
    expect(screen.getByText("Remaining")).toBeInTheDocument();
  });

  it("shows an empty state instead of a gauge", () => {
    render(<BalanceDonut {...base} isEmpty />);
    expect(screen.getByText("No data to display.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("draws no available arc at zero", () => {
    const { container } = render(<BalanceDonut {...base} ratio={0} />);
    expect(container.querySelectorAll("circle")).toHaveLength(1);
  });

  it.each([2, -1])("clamps ratio %s so the arc stays within the track", (ratio) => {
    const { container } = render(<BalanceDonut {...base} ratio={ratio} />);
    const circles = container.querySelectorAll("circle");
    const dash = (c: Element) => Number(c.getAttribute("stroke-dasharray")!.split(" ")[0]);
    const circumference = 2 * Math.PI * ((130 - 14) / 2);
    expect(dash(circles[0])).toBeGreaterThanOrEqual(0);
    if (circles[1]) expect(dash(circles[1])).toBeCloseTo(circumference);
  });

  it("uses theme-neutral track colors", () => {
    const { container } = render(<BalanceDonut {...base} ratio={0.5} />);
    expect(container.querySelector("circle")?.getAttribute("stroke")).toBe("rgba(128,128,128,0.22)");
  });
});
