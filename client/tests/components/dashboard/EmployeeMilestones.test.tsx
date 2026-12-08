import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EmployeeMilestones from "@/components/dashboard/EmployeeMilestones";
import type { DashboardStats } from "@/hooks/dashboard/useDashboardStats";
import { gqlRequest } from "@/lib/graphql-client";

vi.mock("@/lib/graphql-client", () => ({ gqlRequest: vi.fn() }));

const mockedGqlRequest = vi.mocked(gqlRequest);

function dateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function milestoneData(): DashboardStats {
  const today = new Date(2026, 11, 2, 12);
  const tomorrow = new Date(2026, 11, 3, 12);
  const yesterday = new Date(2026, 11, 1, 12);
  return {
    today: dateString(today),
    totalEmployees: 3,
    activeEmployees: 3,
    onNoticeEmployees: 0,
    exitedEmployees: 0,
    presentToday: 0,
    onLeaveToday: 0,
    pendingApprovals: 0,
    newJoiners: [
      { id: "joiner-today", employeeCode: "E001", name: "Ravi Kumar", department: "Engineering", joinedAt: dateString(today) },
      { id: "joiner-recent", employeeCode: "E002", name: "Maya Singh", department: "People", joinedAt: dateString(yesterday) },
    ],
    upcomingBirthdays: [
      { id: "birthday-today", name: "Asha Rao", month: today.getMonth() + 1, day: today.getDate() },
      { id: "birthday-tomorrow", name: "Jatin Gupta", month: tomorrow.getMonth() + 1, day: tomorrow.getDate() },
    ],
    upcomingAnniversaries: [
      { id: "anniversary-today", name: "Isha Khan", years: 2, month: today.getMonth() + 1, day: today.getDate() },
      { id: "anniversary-future", name: "Sam Lee", years: 1, month: tomorrow.getMonth() + 1, day: tomorrow.getDate() },
    ],
  };
}

function renderMilestones(data = milestoneData()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <EmployeeMilestones data={data} isLoading={false} isError={false} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mockedGqlRequest.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("EmployeeMilestones", () => {
  it("groups today's events separately from upcoming events and recent joiners", async () => {
    const user = userEvent.setup();
    renderMilestones();

    expect(screen.getByRole("tab", { name: /1 Birthdays/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /1 Work Anniversaries/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /1 New joinees/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Birthdays today" })).toBeInTheDocument();
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("Wish")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Upcoming Birthdays" })).toBeInTheDocument();
    expect(screen.getByText("Tomorrow")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Work Anniversaries/ }));
    expect(screen.getByRole("heading", { name: "Work Anniversaries today" })).toBeInTheDocument();
    expect(screen.getByText("Isha Khan")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Upcoming Work Anniversaries" })).toBeInTheDocument();
    expect(screen.getByText("Sam Lee")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /New joinees/ }));
    expect(screen.getByRole("heading", { name: "New joinees today" })).toBeInTheDocument();
    expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recent joinees" })).toBeInTheDocument();
    expect(screen.getByText("Maya Singh")).toBeInTheDocument();
  });

  it("shows the full name and milestone when hovering an employee avatar", async () => {
    const user = userEvent.setup();
    renderMilestones();

    await user.hover(screen.getByRole("button", {
      name: "Asha Rao: Asha Rao has a birthday today",
    }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent("Asha Rao has a birthday today");
  });

  it("opens employee contact details from the three-dot action and links to the profile", async () => {
    mockedGqlRequest.mockResolvedValue({
      employee: {
        id: "birthday-today",
        email: "asha.rao@example.com",
        phone: "+1 555 0100",
        department: { name: "Engineering" },
        designation: { title: "Software Engineer" },
        location: { name: "Seattle" },
        businessUnit: { name: "Platform" },
      },
    });
    const user = userEvent.setup();
    renderMilestones();

    await user.click(screen.getByRole("button", { name: "Open Asha Rao profile details" }));

    expect(await screen.findByRole("dialog", { name: "Asha Rao employee details" })).toBeInTheDocument();
    expect(await screen.findByText("asha.rao@example.com")).toBeInTheDocument();
    expect(screen.getByText("+1 555 0100")).toBeInTheDocument();
    expect(screen.getByText("Software Engineer")).toBeInTheDocument();
    expect(screen.getByText("Seattle")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Asha Rao profile" })).toHaveAttribute(
      "href",
      "/employees/birthday-today",
    );
  });
});
