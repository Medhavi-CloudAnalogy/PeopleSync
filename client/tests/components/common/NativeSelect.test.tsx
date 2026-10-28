import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NativeSelect } from "@/components/ui/native-select";

describe("NativeSelect", () => {
  it("is a real select, so required and onChange work natively", async () => {
    const onChange = vi.fn();
    render(
      <NativeSelect aria-label="Role" required onChange={onChange} defaultValue="">
        <option value="">Pick</option>
        <option value="HR">HR</option>
      </NativeSelect>,
    );
    const select = screen.getByLabelText("Role");
    expect(select.tagName).toBe("SELECT");
    expect(select).toBeRequired();
    await userEvent.selectOptions(select, "HR");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(select).toHaveValue("HR");
  });

  it("can be disabled", () => {
    render(<NativeSelect aria-label="Role" disabled><option>a</option></NativeSelect>);
    expect(screen.getByLabelText("Role")).toBeDisabled();
  });

  it("applies the size and puts className on the wrapper", () => {
    const { container } = render(
      <NativeSelect aria-label="Role" size="sm" className="custom"><option>a</option></NativeSelect>,
    );
    const wrapper = container.firstElementChild!;
    expect(wrapper).toHaveClass("custom");
    expect(wrapper).toHaveAttribute("data-size", "sm");
    expect(screen.getByLabelText("Role")).toHaveAttribute("data-size", "sm");
  });

  it("hides the decorative chevron from assistive tech", () => {
    const { container } = render(<NativeSelect aria-label="Role"><option>a</option></NativeSelect>);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
