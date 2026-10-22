"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Tabs only up to Performance tab as requested
const ME_NAV_TABS = [
  { label: "ATTENDANCE", href: "/me/attendance/logs" },
  { label: "TIMESHEET", href: "/me/timesheet/all-timesheets?fromTimesheet=false" },
  { label: "LEAVE", href: "/me/leave" },
  { label: "PERFORMANCE", href: "#/me/performance" },
];

export default function MeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLeave = pathname.startsWith("/me/leave");
  const isAttendance = pathname.startsWith("/me/attendance");
  const isTimesheet = pathname.startsWith("/me/timesheet");

  return (
    <div className="flex min-h-[calc(100vh-60px)] flex-col bg-background text-foreground">
      {/* Top horizontal navbar for Me section */}
      <div className="sticky top-[60px] z-10 border-b border-border bg-card">
        <div className="flex h-12 items-center px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-6 sm:space-x-8" aria-label="Me Navigation Tabs">
            {ME_NAV_TABS.map((tab) => {
              const active =
                (tab.label === "LEAVE" && isLeave) ||
                (tab.label === "ATTENDANCE" && isAttendance) ||
                (tab.label === "TIMESHEET" && isTimesheet);

              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={cn(
                    "relative flex h-12 items-center text-xs font-bold uppercase tracking-wider transition-colors sm:text-sm",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <>
                      {/* Active indicator bar */}
                      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#8b5cf6]" />
                      {/* Upward caret triangle pointing at tab like in Keka screenshots */}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-1/2 size-0 -translate-x-1/2 translate-y-[1px] border-x-[5px] border-b-[5px] border-x-transparent border-b-[#8b5cf6]"
                      />
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Secondary Subtab row (Summary) for Leave */}
        {isLeave && (
          <div className="border-t border-border bg-background px-4 sm:px-6 lg:px-8">
            <div className="flex h-10 items-center space-x-6">
              <button
                type="button"
                className="relative flex h-10 items-center border-b-2 border-[#8b5cf6] text-xs font-medium text-foreground transition-colors sm:text-sm"
              >
                Summary
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Me Content */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
