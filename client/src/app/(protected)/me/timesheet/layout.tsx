"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { id: "all-timesheets", label: "All Timesheets" },
  { id: "past-due", label: "Past Due" },
  { id: "rejected-timesheets", label: "Rejected Timesheets" },
  { id: "project-time", label: "Project Time" },
  { id: "time-summary", label: "Time Summary" },
  { id: "my-tasks", label: "My Tasks" },
  { id: "projects-allocated", label: "Projects Allocated" },
];

export default function TimesheetLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-full bg-background text-foreground">
      <div className="sticky top-[108px] z-[5] border-b border-border bg-background">
        <nav
          aria-label="Timesheet sections"
          className="flex gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8"
        >
          {tabs.map((tab) => {
            const href = `/me/timesheet/${tab.id}?fromTimesheet=false`;
            const active = pathname === `/me/timesheet/${tab.id}`;
            return (
              <Link
                key={tab.id}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative shrink-0 px-3 py-3 text-sm transition-colors ${
                  active
                    ? "font-semibold text-primary after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
