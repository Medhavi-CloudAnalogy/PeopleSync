import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KIND_LABEL, ProjectStatusBadge, STATUS_LABEL, formatDate, personName } from "@/components/projects/project-utils";

describe("project-utils", () => {
  it("labels every status and task kind", () => {
    expect(STATUS_LABEL).toEqual({ ACTIVE: "Active", ON_HOLD: "On hold", CLOSED: "Closed" });
    expect(KIND_LABEL.NON_BILLABLE).toBe("Non-billable");
  });

  it("renders the status badge text", () => {
    render(<ProjectStatusBadge status="ON_HOLD" />);
    expect(screen.getByText("On hold")).toBeInTheDocument();
  });

  it("formats a date without shifting the day", () => {
    expect(formatDate("2026-03-01")).toBe("01 Mar 2026");
    expect(formatDate(null)).toBe("-");
  });

  it("joins first and last name", () => {
    expect(personName({ firstName: "Asha", lastName: "Rao" })).toBe("Asha Rao");
  });
});
