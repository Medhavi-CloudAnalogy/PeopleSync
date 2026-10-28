"use client";

import Link from "next/link";
import { useMyRejectedTimesheets } from "@/hooks/timesheets/useTimesheet";
import { formatMinutes } from "@/lib/timesheet";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "./TimesheetStates";
import { displayDate, panelClass, routeForTab } from "./timesheet-utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function RejectedTimesheetsPage() {
  const query = useMyRejectedTimesheets();
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <>
      <PageHeader title="Rejected Timesheets" description="Entries returned for updates by your reviewer." />
      <section className={panelClass}>
        {query.data?.items.length ? (
          <div className="overflow-x-auto">
            <Table containerClassName="rounded-none border-0 bg-transparent shadow-none" className="w-full min-w-[720px]">
              <TableHeader className="bg-muted/60 text-xs text-muted-foreground">
                <TableRow>
                  <TableHead className="px-4 py-3">Week</TableHead>
                  <TableHead className="px-4 py-3">Project / task</TableHead>
                  <TableHead className="px-4 py-3">Rejected entries</TableHead>
                  <TableHead className="px-4 py-3">Total</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((item) => (
                  <TableRow key={`${item.weekStart}-${item.task.id}`}>
                    <TableCell className="whitespace-normal px-4 py-3">{displayDate(item.weekStart)}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{item.task.project.name} · {item.task.name}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{item.entries.length}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{formatMinutes(item.totalMinutes)}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">
                      <Link className="text-primary hover:underline" href={`${routeForTab("all-timesheets")}&week=${item.weekStart}`}>
                        Review week
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <EmptyState title="No rejected entries" detail="Any entries returned by a reviewer will appear here." />
        )}
      </section>
    </>
  );
}
