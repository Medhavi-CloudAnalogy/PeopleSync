import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import ObjectivesPage from "@/components/performance/ObjectivesPage";

beforeEach(() => {
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("ObjectivesPage", () => {
  it("filters objectives by search and status", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);

    await user.selectOptions(screen.getByLabelText("Status"), "Not started");
    await user.type(screen.getByLabelText("Search objectives"), "AI");

    expect(screen.getByText("Technical Learning & AI Enablement")).toBeInTheDocument();
    expect(screen.getByText("AI Enablement")).toBeInTheDocument();
    expect(screen.queryByText("Client Interview Readiness")).not.toBeInTheDocument();
  });

  it("adds a new objective to the selected timeframe", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    await user.type(screen.getByLabelText("Objective name"), "Improve onboarding");
    await user.click(screen.getByRole("button", { name: "Show tags" }));
    await user.type(screen.getByLabelText("Objective tags"), "People, Enablement");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Next" }));
    await user.selectOptions(screen.getByLabelText("Metric name"), "Customer satisfaction");
    await user.click(screen.getByRole("button", { name: "Add key result" }));
    await user.type(screen.getByLabelText("Key result 1"), "Complete onboarding improvements");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add" }));

    expect(screen.getByText("Improve onboarding")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Objective added.");
    await user.click(screen.getByRole("button", { name: "Expand Improve onboarding" }));
    expect(screen.getByText("Complete onboarding improvements")).toBeInTheDocument();
    expect(screen.getByText((_, element) => element?.tagName === "P" && element.textContent?.includes("Success metric: Customer satisfaction") === true)).toBeInTheDocument();
  });

  it("requires an objective title for key results and allows saving a draft", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Add objective" })[0]);
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Add key result" }));
    expect(toast.error).toHaveBeenCalledWith("Enter the objective title before adding a key result.");
    await user.click(screen.getByRole("button", { name: /^Add$/ }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter an objective name");
    await user.click(screen.getByRole("button", { name: "Objective details" }));
    await user.type(screen.getByLabelText("Objective name"), "Prepare onboarding guide");
    await user.click(screen.getByRole("button", { name: "Save as draft" }));

    expect(screen.getByText("Prepare onboarding guide")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Objective saved as draft.");
  });

  it("updates progress and recalculates the objective status", async () => {
    const user = userEvent.setup();
    render(<ObjectivesPage />);
    await user.click(screen.getAllByRole("button", { name: "Update progress" })[0]);
    fireEvent.change(screen.getByRole("slider", { name: "Objective progress" }), { target: { value: "50" } });
    await user.click(screen.getByRole("button", { name: "Save progress" }));

    expect(toast.success).toHaveBeenCalledWith("Objective progress updated.");
    expect(screen.getAllByText("Needs attention · 1")).toHaveLength(1);
    expect(screen.getAllByText("Not started · 3")).toHaveLength(1);
  });
});
