import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SideDrawer from "@/components/common/SideDrawer";

describe("SideDrawer", () => {
  it("renders nothing when closed", () => {
    render(<SideDrawer open={false} title="Details" onClose={() => {}}>Body</SideDrawer>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders an accessible dialog with title, body and footer", () => {
    render(<SideDrawer open title="Details" onClose={() => {}} footer={<button>Save</button>}>Body text</SideDrawer>);
    expect(screen.getByRole("dialog", { name: "Details" })).toBeInTheDocument();
    expect(screen.getByText("Body text")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("calls onClose from the close button", async () => {
    const onClose = vi.fn();
    render(<SideDrawer open title="Details" onClose={onClose}>Body</SideDrawer>);
    await userEvent.click(screen.getByRole("button", { name: "Close drawer" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", async () => {
    const onClose = vi.fn();
    render(<SideDrawer open title="Details" onClose={onClose}>Body</SideDrawer>);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
