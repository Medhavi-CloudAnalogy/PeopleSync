"use client";

import { Fragment, useMemo, useState } from "react";
import { CalendarDays, ChevronRight, Download, Search } from "lucide-react";
import { useAllocatedProjects } from "@/hooks/projects/useProjects";
import { useMyProjectTimesheets } from "@/hooks/timesheets/useTimesheet";
import type { ProjectTimesheetWeek } from "@/hooks/timesheets/useTimesheet";
import { addDays, formatMinutes, mondayOf } from "@/lib/timesheet";
import { formatUserDate } from "@/lib/user-preferences";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PAGE_SIZE = 10;
const fmt = (value: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) =>
  formatUserDate(value.slice(0, 10), { timeZone: "UTC", weekday: opts.weekday });
const hours = (minutes: number) => `${formatMinutes(minutes)} Hrs`;
const statusLabel = (s: ProjectTimesheetWeek["status"]) =>
  s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ");
const statusTone = (s: ProjectTimesheetWeek["status"]) =>
  s === "APPROVED"
    ? "text-success"
    : s === "REJECTED"
      ? "text-destructive"
      : "text-warning";

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-5 py-4">
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-sm font-medium">{label}</p>
    </div>
  );
}

export function ProjectTimeTab() {
  const [projectSearch, setProjectSearch] = useState("");
  const [projectId, setProjectId] = useState<string>();
  const [from, setFrom] = useState(() => addDays(mondayOf(), -28));
  const [to, setTo] = useState(() => addDays(mondayOf(), 6));
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);

  const projectsQuery = useAllocatedProjects(projectSearch || undefined);
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const selected = projectId ?? projects[0]?.id;
  const query = useMyProjectTimesheets(selected, from, to);
  const data = query.data;

  const weeks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = data?.weeks ?? [];
    if (!q) return all;
    return all.filter((w) =>
      `${fmt(w.weekStart)} ${fmt(w.weekEnd)} ${statusLabel(w.status)} ${w.tasks.map((t) => t.task.name).join(" ")}`
        .toLowerCase()
        .includes(q),
    );
  }, [data, search]);
  const pages = Math.max(1, Math.ceil(weeks.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = weeks.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const download = () => {
    const rows = [
      ["Timesheet period", "Date submitted", "Billable", "Non-billable", "Total", "Status"],
      ...weeks.map((w) => [
        `${fmt(w.weekStart)} - ${fmt(w.weekEnd)}`,
        w.submittedAt ? fmt(w.submittedAt) : "",
        formatMinutes(w.billableMinutes),
        formatMinutes(w.nonBillableMinutes),
        formatMinutes(w.totalMinutes),
        statusLabel(w.status),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "project-time.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <aside className="self-start overflow-hidden rounded-lg border border-border bg-card">
        <p className="bg-muted/60 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Projects
        </p>
        <div className="flex items-center gap-2 border-y border-border px-3 py-2">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={projectSearch}
            onChange={(e) => setProjectSearch(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <ul>
          {projects.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">No projects</li>}
          {projects.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => { setProjectId(p.id); setPage(1); }}
                className={`w-full border-b border-border/60 px-4 py-3 text-left last:border-b-0 ${
                  selected === p.id ? "bg-primary/10" : "hover:bg-muted"
                }`}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium">{p.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{p.code}</span>
                </span>
                <span className="block truncate text-xs text-muted-foreground">{p.clientName ?? "—"}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="min-w-0 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard value={hours(data?.totalMinutes ?? 0)} label="Total Duration" />
          <StatCard value={hours(data?.billableMinutes ?? 0)} label="Billable" />
          <StatCard value={hours(data?.nonBillableMinutes ?? 0)} label="Non-Billable" />
        </div>

        <div className="flex flex-wrap items-stretch rounded-lg border border-border bg-card">
          <div className="flex items-center gap-3 border-r border-border px-4 py-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Date range</p>
              <div className="flex items-center gap-1 text-sm">
                <input type="date" value={from} onChange={(e) => { if (e.target.value) { setFrom(e.target.value); setPage(1); } }} className="bg-transparent text-sm" aria-label="From date" />
                <span className="text-muted-foreground">-</span>
                <input type="date" value={to} onChange={(e) => { if (e.target.value) { setTo(e.target.value); setPage(1); } }} className="bg-transparent text-sm" aria-label="To date" />
              </div>
            </div>
            <CalendarDays className="size-4 text-muted-foreground" />
          </div>
          <div className="flex min-w-48 flex-1 items-center gap-2 px-4">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          {query.error ? (
            <p role="alert" className="p-6 text-sm text-destructive">{query.error.message}</p>
          ) : query.isLoading ? (
            <ListSkeleton label="Loading" className="p-6" />
          ) : weeks.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
              <p className="text-lg font-medium text-muted-foreground">No timesheets logged</p>
              <p className="mt-3 text-sm text-muted-foreground">Timesheets logged against this project will appear here.</p>
            </div>
          ) : (
            <>
              <div className="flex justify-end px-4 py-3">
                <button type="button" onClick={download} aria-label="Download CSV" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted">
                  <Download className="size-4" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-[760px] text-left text-sm">
                  <TableHeader className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <TableRow>
                      <TableHead className="w-8 px-3 py-3" />
                      <TableHead className="px-3 py-3 font-medium">Timesheet period</TableHead>
                      <TableHead className="px-3 py-3 font-medium">Date submitted</TableHead>
                      <TableHead className="px-3 py-3 font-medium">Billable</TableHead>
                      <TableHead className="px-3 py-3 font-medium">Non-billable</TableHead>
                      <TableHead className="px-3 py-3 font-medium">Total</TableHead>
                      <TableHead className="px-3 py-3 font-medium">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((w) => {
                      const expanded = open === w.weekStart;
                      return (
                        <Fragment key={w.weekStart}>
                          <TableRow className="border-t border-border">
                            <TableCell className="px-3 py-5">
                              <button
                                type="button"
                                aria-label={expanded ? "Collapse" : "Expand"}
                                aria-expanded={expanded}
                                onClick={() => setOpen(expanded ? null : w.weekStart)}
                                className="text-muted-foreground"
                              >
                                <ChevronRight className={`size-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
                              </button>
                            </TableCell>
                            <TableCell className="px-3 py-5">{fmt(w.weekStart)} - {fmt(w.weekEnd, { day: "2-digit", month: "short", year: "numeric" })}</TableCell>
                            <TableCell className="px-3 py-5">{w.submittedAt ? fmt(w.submittedAt) : "—"}</TableCell>
                            <TableCell className="px-3 py-5">{formatMinutes(w.billableMinutes)}</TableCell>
                            <TableCell className="px-3 py-5">{formatMinutes(w.nonBillableMinutes)}</TableCell>
                            <TableCell className="px-3 py-5">{formatMinutes(w.totalMinutes)}</TableCell>
                            <TableCell className={`px-3 py-5 font-medium ${statusTone(w.status)}`}>{statusLabel(w.status)}</TableCell>
                          </TableRow>
                          {expanded && (
                            <TableRow className="bg-muted/30">
                              <TableCell />
                              <TableCell colSpan={6} className="px-3 py-3">
                                <ul className="space-y-1.5">
                                  {w.tasks.map((t) => (
                                    <li key={t.task.id} className="flex justify-between gap-3 text-sm">
                                      <span>{t.task.name} <span className="text-xs text-muted-foreground">{t.task.code}</span></span>
                                      <span className="text-muted-foreground">{formatMinutes(t.minutes)}</span>
                                    </li>
                                  ))}
                                </ul>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-4 border-t border-border px-4 py-3 text-sm">
                <span className="font-medium">
                  {(current - 1) * PAGE_SIZE + 1} to {Math.min(current * PAGE_SIZE, weeks.length)} of {weeks.length}
                </span>
                <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} className="rounded px-2 py-1 hover:bg-muted disabled:opacity-40">‹</button>
                <span className="font-medium">Page {current} of {pages}</span>
                <button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)} className="rounded px-2 py-1 hover:bg-muted disabled:opacity-40">›</button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
