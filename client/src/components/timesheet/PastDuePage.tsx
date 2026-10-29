"use client";

import Link from "next/link";
import { useMyPastDueTimesheets } from "@/hooks/timesheets/useTimesheet";
import { formatMinutes } from "@/lib/timesheet";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "./TimesheetStates";
import { displayDate, panelClass, routeForTab } from "./timesheet-utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function PastDuePage() {
  const query = useMyPastDueTimesheets();
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <>
      <PageHeader title="Past Due" description="Weeks that still need timesheet entries or submission." />
      <section className={panelClass}>
        {query.data?.length ? (
          <div className="overflow-x-auto">
            <Table containerClassName="rounded-none border-0 bg-transparent shadow-none" className="w-full min-w-[620px]">
              <TableHeader className="bg-muted/60 text-xs text-muted-foreground">
                <TableRow>
                  <TableHead className="px-4 py-3">Week</TableHead>
                  <TableHead className="px-4 py-3">Reason</TableHead>
                  <TableHead className="px-4 py-3">Logged</TableHead>
                  <TableHead className="px-4 py-3">Expected</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.map((week) => (
                  <TableRow key={week.weekStart}>
                    <TableCell className="whitespace-normal px-4 py-3">
                      {displayDate(week.weekStart)} - {displayDate(week.weekEnd, { day: "2-digit", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{week.reason === "MISSING" ? "Missing timesheet" : "Not submitted"}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{formatMinutes(week.loggedMinutes)}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{formatMinutes(week.expectedMinutes)}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">
                      <Link className="text-primary hover:underline" href={`${routeForTab("all-timesheets")}&week=${week.weekStart}`}>
                        Open week
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <EmptyState title="You're all caught up" detail="There are no past-due timesheets for your allocated projects." />
        )}
      </section>
    </>
  );
}
