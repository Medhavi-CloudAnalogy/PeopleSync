"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, RefreshCw, Search } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTeamTimesheets } from "@/hooks/timesheets/useTimesheet";
import type { TeamTimesheetRow } from "@/lib/timesheet";
import { formatMinutes, mondayOf } from "@/lib/timesheet";
import { TimesheetStatusBadge, ReviewWeekNavigator } from "./ReviewTimesheetComponents";

function normalizedWeek(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return mondayOf();
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return mondayOf();
  try {
    return mondayOf(value) === value ? value : mondayOf();
  } catch {
    return mondayOf();
  }
}

function initials(employee: TeamTimesheetRow["employee"]) {
  return `${employee.firstName.slice(0, 1)}${employee.lastName?.slice(0, 1) ?? ""}`.toUpperCase();
}

function employeeName(employee: TeamTimesheetRow["employee"]) {
  return `${employee.firstName} ${employee.lastName ?? ""}`.trim();
}

export default function TeamTimesheetsClient({
  initialWeek,
  initialPage,
  initialSearch,
}: {
  initialWeek?: string;
  initialPage?: string;
  initialSearch?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [weekStart, setWeekStart] = useState(() => normalizedWeek(initialWeek));
  const [page, setPage] = useState(() => {
    const parsed = Number(initialPage);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  });
  const [searchText, setSearchText] = useState(initialSearch ?? "");
  const [search, setSearch] = useState(initialSearch ?? "");

  function updateUrl(next: { week?: string; page?: number; q?: string }) {
    const params = new URLSearchParams();
    const week = next.week ?? weekStart;
    const nextPage = next.page ?? page;
    const q = next.q ?? searchText;
    params.set("week", week);
    if (nextPage > 1) params.set("page", String(nextPage));
    if (q.trim()) params.set("q", q.trim());
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = searchText.trim();
      setSearch(nextSearch);
      setPage(1);
      const params = new URLSearchParams();
      params.set("week", weekStart);
      if (nextSearch) params.set("q", nextSearch);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [pathname, router, searchText, weekStart]);

  const query = useTeamTimesheets({
    weekStart,
    page,
    pageSize: 20,
    search: search || undefined,
  });

  function changeWeek(nextWeek: string) {
    const validWeek = normalizedWeek(nextWeek);
    setWeekStart(validWeek);
    setPage(1);
    updateUrl({ week: validWeek, page: 1 });
  }

  function changePage(nextPage: number) {
    setPage(nextPage);
    updateUrl({ page: nextPage });
  }

  function reviewHref(employee: TeamTimesheetRow["employee"]) {
    const params = new URLSearchParams({
      week: weekStart,
      page: String(page),
      q: search,
      name: employeeName(employee),
      code: employee.employeeCode ?? "",
    });
    return `/timesheets/team/${encodeURIComponent(employee.id)}?${params.toString()}`;
  }

  const items = query.data?.items ?? [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Team Timesheets"
        description="Review submitted time for your reports and managed projects."
        actions={<ReviewWeekNavigator weekStart={weekStart} onChange={changeWeek} />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search by employee name or code"
            placeholder="Search name or employee code"
            className="pl-9"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Week of {new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${weekStart}T00:00:00.000Z`))}
        </p>
      </div>

      {query.isError && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <span className="flex items-center gap-2"><AlertCircle className="size-4 shrink-0" />{query.error.message || "Could not load team timesheets."}</span>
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
              <TableHead>Week status</TableHead>
              <TableHead className="min-w-52">Logged / expected</TableHead>
              <TableHead>Pending review</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading && Array.from({ length: 6 }, (_, index) => (
              <TableRow key={`skeleton-${index}`}>
                <TableCell><div className="flex items-center gap-3"><Skeleton className="size-9 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20" /></div></div></TableCell>
                <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                <TableCell><Skeleton className="mb-2 h-4 w-28" /><Skeleton className="h-1.5 w-40" /></TableCell>
                <TableCell><Skeleton className="h-5 w-12 rounded-full" /></TableCell>
                <TableCell><Skeleton className="ml-auto h-8 w-20" /></TableCell>
              </TableRow>
            ))}
            {!query.isLoading && !query.isError && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-40 text-center">
                  <p className="font-medium">No one to review this week</p>
                  <p className="mt-1 text-sm text-muted-foreground">No employees in your review scope matched this week or search.</p>
                </TableCell>
              </TableRow>
            )}
            {!query.isError && items.map((item) => {
              const percent = item.expectedMinutes
                ? Math.min(100, (item.loggedMinutes / item.expectedMinutes) * 100)
                : 0;
              return (
                <TableRow key={item.employee.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{initials(item.employee)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium">{employeeName(item.employee)}</p>
                        <p className="text-xs text-muted-foreground">{item.employee.employeeCode}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><TimesheetStatusBadge status={item.status} /></TableCell>
                  <TableCell>
                    <div className="mb-1 flex justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground">{formatMinutes(item.loggedMinutes)} / {formatMinutes(item.expectedMinutes)}</span>
                      <span className="text-muted-foreground">{Math.round(percent)}%</span>
                    </div>
                    <Progress aria-label={`${Math.round(percent)} percent of expected time`} value={percent} />
                  </TableCell>
                  <TableCell>
                    {item.pendingCount > 0 ? (
                      <Badge className="bg-accent/30 text-accent-foreground">{item.pendingCount} pending</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={reviewHref(item.employee)}>Review</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {query.data && query.data.total > 0 && (
          <div className="border-t border-border px-4 py-3">
            <Pagination
              page={page}
              pageSize={query.data.pageSize}
              total={query.data.total}
              onPage={changePage}
            />
          </div>
        )}
      </section>
    </div>
  );
}
