import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ useTimesheetQueue: vi.fn() }));
vi.mock("@/hooks/timesheets/useTimesheet", () => hooks);

vi.mock("@/components/common/Pagination", () => ({
  default: (props: { onPage: (p: number) => void }) => <button onClick={() => props.onPage(2)}>next page</button>,
}));

import TimesheetQueueClient from "@/components/timesheet/TimesheetQueueClient";

const item = {
  weekStart: "2026-03-02",
  totalMinutes: 150,
  employee: { id: "e1", employeeCode: "E-1", firstName: "Asha", lastName: "Rao" },
  task: { id: "t1", code: "APO-1", name: "Dev", kind: "BILLABLE", project: { id: "p1", code: "APO", name: "Apollo" } },
  entries: [{ id: "a" }, { id: "b" }],
};

const result = (over: Record<string, unknown> = {}) =>
  hooks.useTimesheetQueue.mockReturnValue({
    data: { items: [item], total: 1, page: 1, pageSize: 20 },
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    ...over,
  });

beforeEach(() => {
  hooks.useTimesheetQueue.mockReset();
  result();
});

describe("TimesheetQueueClient", () => {
  it("lists pending items with employee, task, entry count and total", () => {
    render(<TimesheetQueueClient />);
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("E-1")).toBeInTheDocument();
    expect(screen.getByText("Apollo · Dev")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("2:30")).toBeInTheDocument();
  });

  it("links Review to the employee week view", () => {
    render(<TimesheetQueueClient />);
    const href = screen.getByRole("link", { name: "Review" }).getAttribute("href") ?? "";
    expect(href).toContain("/timesheets/team/e1?");
    expect(href).toContain("week=2026-03-02");
  });

  it("shows an empty state when nothing is waiting", () => {
    result({ data: { items: [], total: 0, page: 1, pageSize: 20 } });
    render(<TimesheetQueueClient />);
    expect(screen.getByText("Nothing waiting for review")).toBeInTheDocument();
  });

  it("shows skeleton rows while loading without the empty state", () => {
    result({ data: undefined, isLoading: true });
    render(<TimesheetQueueClient />);
    expect(screen.queryByText("Nothing waiting for review")).not.toBeInTheDocument();
  });

  it("shows the error and retries", async () => {
    const refetch = vi.fn();
    result({ data: undefined, isError: true, error: new Error("boom"), refetch });
    render(<TimesheetQueueClient />);
    expect(screen.getByRole("alert")).toHaveTextContent("boom");
    await userEvent.click(screen.getByRole("button", { name: /Retry/ }));
    expect(refetch).toHaveBeenCalled();
  });

  it("requests the next server page", async () => {
    render(<TimesheetQueueClient />);
    await userEvent.click(screen.getByRole("button", { name: "next page" }));
    expect(hooks.useTimesheetQueue).toHaveBeenLastCalledWith({ page: 2, pageSize: 20 });
  });
});
