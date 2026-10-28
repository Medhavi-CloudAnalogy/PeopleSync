"use client";

import { Fragment, useMemo, useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, Download, Search } from "lucide-react";
import { useAllocatedProjects } from "@/hooks/projects/useProjects";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PAGE_SIZE = 10;
const STATUS_LABEL = { ACTIVE: "In Progress", ON_HOLD: "On Hold", CLOSED: "Closed" } as const;
const fmt = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${value.slice(0, 10)}T00:00:00.000Z`),
      )
    : "NA";

const filterCell = "flex items-center justify-between gap-3 border-r border-border px-4 py-3 text-sm text-muted-foreground";

export function ProjectsAllocatedTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [till, setTill] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const query = useAllocatedProjects(search || undefined);

  const rows = useMemo(
    () =>
      (query.data ?? []).filter(
        (p) =>
          (!status || p.status === status) &&
          (!from || !p.endsOn || p.endsOn >= from) &&
          (!till || !p.startsOn || p.startsOn <= till),
      ),
    [query.data, status, from, till],
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const download = () => {
    const lines = [
      ["Project", "Status", "Managers", "Duration"],
      ...rows.map((p) => [
        p.name,
        STATUS_LABEL[p.status],
        p.managers.map((m) => `${m.firstName} ${m.lastName}`).join("; "),
        `${fmt(p.startsOn)} - ${fmt(p.endsOn)}`,
      ]),
    ];
    const url = URL.createObjectURL(new Blob([lines.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "projects-allocated.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="grid sm:grid-cols-[1fr_1fr_1fr_2fr]">
        <label className={filterCell}>
          <span className="flex flex-col text-xs">
            Allocation From
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="bg-transparent text-sm text-foreground" />
          </span>
          <CalendarDays className="size-4" />
        </label>
        <label className={filterCell}>
          <span className="flex flex-col text-xs">
            Allocation Till
            <input type="date" value={till} onChange={(e) => { setTill(e.target.value); setPage(1); }} className="bg-transparent text-sm text-foreground" />
          </span>
          <CalendarDays className="size-4" />
        </label>
        <label className={`${filterCell} relative`}>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            aria-label="Project status"
            className="w-full appearance-none bg-transparent text-sm text-foreground outline-none"
          >
            <option value="">Project Status</option>
            <option value="ACTIVE">In Progress</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="CLOSED">Closed</option>
          </select>
          <ChevronDown className="pointer-events-none size-4 shrink-0" />
        </label>
        <div className="flex items-center gap-2 px-4 py-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-border px-4 py-3">
        <button type="button" onClick={download} aria-label="Download CSV" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted">
          <Download className="size-4" />
        </button>
      </div>

      {query.error ? (
        <p role="alert" className="p-6 text-sm text-destructive">{query.error.message}</p>
      ) : query.isLoading ? (
        <ListSkeleton label="Loading" className="p-6" />
      ) : rows.length === 0 ? (
        <p className="border-t border-border p-10 text-center text-sm text-muted-foreground">No projects found</p>
      ) : (
        <div className="overflow-x-auto">
          <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-[720px] text-left text-sm">
            <TableHeader className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
              <TableRow>
                <TableHead className="w-12 px-4 py-3" />
                <TableHead className="px-3 py-3 font-medium">Project</TableHead>
                <TableHead className="px-3 py-3 font-medium">Project status</TableHead>
                <TableHead className="px-3 py-3 font-medium">Project managers</TableHead>
                <TableHead className="px-3 py-3 font-medium">Project duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((p) => {
                const expanded = open === p.id;
                return (
                  <Fragment key={p.id}>
                    <TableRow className="border-t border-border">
                      <TableCell className="px-4 py-5">
                        <button type="button" aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} onClick={() => setOpen(expanded ? null : p.id)} className="text-muted-foreground">
                          <ChevronRight className={`size-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
                        </button>
                      </TableCell>
                      <TableCell className="px-3 py-5 font-medium">{p.name}</TableCell>
                      <TableCell className="px-3 py-5 font-medium">{STATUS_LABEL[p.status]}</TableCell>
                      <TableCell className="px-3 py-5 text-primary">
                        {p.managers.length ? p.managers.map((m) => `${m.firstName} ${m.lastName}`).join(", ") : "—"}
                      </TableCell>
                      <TableCell className="px-3 py-5 font-medium">{fmt(p.startsOn)} - {fmt(p.endsOn)}</TableCell>
                    </TableRow>
                    {expanded && (
                      <TableRow className="bg-muted/30">
                        <TableCell />
                        <TableCell colSpan={4} className="px-3 py-3">
                          <p className="mb-2 text-xs font-medium text-muted-foreground">Tasks ({p.tasks.length})</p>
                          <ul className="flex flex-wrap gap-2">
                            {p.tasks.map((t) => (
                              <li key={t.id} className="rounded-md bg-muted px-2.5 py-1.5 text-xs">
                                {t.name} <span className="text-muted-foreground">· {t.code}</span>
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
      )}

      <div className="flex flex-wrap items-center justify-end gap-4 border-t border-border px-4 py-3 text-sm">
        <span className="font-medium">
          {rows.length ? (current - 1) * PAGE_SIZE + 1 : 0} to {Math.min(current * PAGE_SIZE, rows.length)} of {rows.length}
        </span>
        <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} className="rounded px-2 py-1 hover:bg-muted disabled:opacity-40">‹</button>
        <span className="font-medium">Page {current} of {pages}</span>
        <button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)} className="rounded px-2 py-1 hover:bg-muted disabled:opacity-40">›</button>
      </div>
    </section>
  );
}
