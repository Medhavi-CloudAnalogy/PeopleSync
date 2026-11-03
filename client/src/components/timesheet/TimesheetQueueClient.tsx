"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTimesheetQueue } from "@/hooks/timesheets/useTimesheet";
import { addDays, formatMinutes } from "@/lib/timesheet";
import { displayDate } from "./timesheet-utils";

const PAGE_SIZE = 20;

export default function TimesheetQueueClient() {
  const [page, setPage] = useState(1);
  const query = useTimesheetQueue({ page, pageSize: PAGE_SIZE });
  const items = query.data?.items ?? [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Review Queue"
        description="Submitted time waiting for your approval, oldest week first."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/timesheets/team">Team Timesheets</Link>
          </Button>
        }
      />

      {query.isError && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <span className="flex items-center gap-2"><AlertCircle className="size-4 shrink-0" />{query.error.message || "Could not load the review queue."}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()}>
            <RefreshCw className="size-4" /> Retry
          </Button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Week</TableHead>
              <TableHead>Project / task</TableHead>
              <TableHead>Entries</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading && Array.from({ length: 5 }, (_, index) => (
              <TableRow key={`skeleton-${index}`}>
                <TableCell><div className="flex items-center gap-3"><Skeleton className="size-9 rounded-full" /><Skeleton className="h-4 w-32" /></div></TableCell>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                <TableCell><Skeleton className="h-5 w-10 rounded-full" /></TableCell>
                <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                <TableCell><Skeleton className="ml-auto h-8 w-20" /></TableCell>
              </TableRow>
            ))}
            {!query.isLoading && !query.isError && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-40 text-center">
                  <p className="font-medium">Nothing waiting for review</p>
                  <p className="mt-1 text-sm text-muted-foreground">Submitted timesheets you can approve will appear here.</p>
                </TableCell>
              </TableRow>
            )}
            {!query.isError && items.map((item) => {
              const name = `${item.employee.firstName} ${item.employee.lastName ?? ""}`.trim();
              const params = new URLSearchParams({ week: item.weekStart, name, code: item.employee.employeeCode ?? "" });
              return (
                <TableRow key={`${item.employee.id}-${item.weekStart}-${item.task.id}`}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {`${item.employee.firstName.slice(0, 1)}${item.employee.lastName?.slice(0, 1) ?? ""}`.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">{item.employee.employeeCode}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{displayDate(item.weekStart)} - {displayDate(addDays(item.weekStart, 6))}</TableCell>
                  <TableCell className="whitespace-normal">{item.task.project.name} · {item.task.name}</TableCell>
                  <TableCell><Badge variant="secondary">{item.entries.length}</Badge></TableCell>
                  <TableCell>{formatMinutes(item.totalMinutes)}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/timesheets/team/${encodeURIComponent(item.employee.id)}?${params.toString()}`}>Review</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {query.data && query.data.total > 0 && (
          <div className="border-t border-border px-4 py-3">
            <Pagination page={page} pageSize={query.data.pageSize} total={query.data.total} onPage={setPage} />
          </div>
        )}
      </section>
    </div>
  );
}
