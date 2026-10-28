"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal, Search } from "lucide-react";
import { type LeaveRequest, type LeaveStatus, type LeaveType, useMyLeaveRequests } from "@/hooks/leave/useLeave";
import { NativeSelect } from "@/components/ui/native-select";
import { HISTORY_PAGE_SIZE, formatDateDisplay } from "@/lib/leave";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STATUS_CLASS: Record<string, string> = {
  APPROVED: "text-success",
  CANCELLED: "text-foreground/80",
  REJECTED: "text-destructive",
};

function statusCaption(row: LeaveRequest) {
  if ((row.status === "APPROVED" || row.status === "REJECTED") && row.reviewedBy) {
    return `by ${row.reviewedBy.firstName} ${row.reviewedBy.lastName}`;
  }
  if (row.status === "CANCELLED") return `by ${row.employee.firstName} ${row.employee.lastName}`;
  return row.status === "PENDING" ? "Pending Review" : "";
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <NativeSelect aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} size="sm">
      {children}
    </NativeSelect>
  );
}

function HistoryRow({
  row,
  menuOpen,
  onToggleMenu,
  onSelect,
  onCancel,
}: {
  row: LeaveRequest;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onSelect: () => void;
  onCancel: () => void;
}) {
  return (
    <TableRow onClick={onSelect} className="cursor-pointer transition-colors hover:bg-muted">
      <TableCell className="px-4 py-3.5 font-medium text-foreground">
        <p className="font-semibold">{formatDateDisplay(row.fromDate)}</p>
        <p className="text-[11px] text-muted-foreground">
          {row.days} Day{row.days > 1 ? "s" : ""}
        </p>
      </TableCell>
      <TableCell className="px-4 py-3.5 text-foreground">
        <p className="font-medium">{row.leaveType.name}</p>
        <p className="text-[11px] text-muted-foreground">Requested on {formatDateDisplay(row.createdAt)}</p>
      </TableCell>
      <TableCell className="px-4 py-3.5">
        <span className={`font-semibold ${STATUS_CLASS[row.status] ?? "text-warning"}`}>
          {row.status.charAt(0) + row.status.slice(1).toLowerCase()}
        </span>
        <p className="text-[11px] text-muted-foreground">{statusCaption(row)}</p>
      </TableCell>
      <TableCell className="px-4 py-3.5 text-foreground">
        {row.employee ? `${row.employee.firstName} ${row.employee.lastName ?? ""}` : "-"}
      </TableCell>
      <TableCell className="px-4 py-3.5 text-foreground/80">{row.reviewedAt ? formatDateDisplay(row.reviewedAt) : "-"}</TableCell>
      <TableCell className="max-w-[200px] truncate px-4 py-3.5 text-foreground/80" title={row.reason}>
        {row.reason}
      </TableCell>
      <TableCell className="px-4 py-3.5 text-muted-foreground">
        {row.status === "REJECTED" ? row.reviewNote || "" : row.status === "CANCELLED" ? row.cancelReason || "" : ""}
      </TableCell>
      <TableCell className="relative px-4 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          aria-label="Actions menu"
          onClick={onToggleMenu}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <MoreHorizontal className="size-4" />
        </button>
        {menuOpen && (
          <div className="absolute right-4 top-10 z-20 w-36 rounded-md border border-border bg-card py-1 text-left shadow-xl">
            <button type="button" onClick={onSelect} className="block w-full px-3 py-1.5 text-xs text-foreground hover:bg-muted">
              View Details
            </button>
            {row.status === "PENDING" && (
              <button type="button" onClick={onCancel} className="block w-full px-3 py-1.5 text-xs text-destructive hover:bg-muted">
                Cancel Request
              </button>
            )}
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

function PageButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded p-1 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
    >
      {children}
    </button>
  );
}

// Remount with a new `key` (the year) to reset filters and pagination.
export function LeaveHistorySection({
  year,
  leaveTypes,
  onSelect,
  onCancel,
}: {
  year: number;
  leaveTypes: LeaveType[] | undefined;
  onSelect: (row: LeaveRequest) => void;
  onCancel: (id: string) => void;
}) {
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const { data, isLoading } = useMyLeaveRequests({
    year,
    page,
    pageSize: HISTORY_PAGE_SIZE,
    search: search || undefined,
    status: statusFilter !== "ALL" ? (statusFilter as LeaveStatus) : undefined,
  });

  const items = useMemo(() => {
    const all = data?.items ?? [];
    if (typeFilter === "ALL") return all;
    return all.filter((r) => r.leaveType.name.toLowerCase().includes(typeFilter.toLowerCase()));
  }, [data, typeFilter]);

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));
  const withReset = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  return (
    <section className="space-y-4">
      <h2 className="text-base font-semibold text-foreground sm:text-lg">Leave History</h2>

      <div className="flex flex-col gap-3 rounded-t-lg border-b border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <FilterSelect label="Filter by Leave Type" value={typeFilter} onChange={withReset(setTypeFilter)}>
            <option value="ALL">Leave Type</option>
            {leaveTypes?.map((t) => (
              <option key={t.id} value={t.name}>
                {t.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Filter by Status" value={statusFilter} onChange={withReset(setStatusFilter)}>
            <option value="ALL">Status</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </FilterSelect>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              aria-label="Search leave requests"
              placeholder="Search"
              value={search}
              onChange={(e) => withReset(setSearch)(e.target.value)}
              className="rounded-md border border-border bg-muted py-2 pl-8 pr-3 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 hover:border-border focus:border-ring"
            />
          </div>
        </div>
        <div className="text-xs text-muted-foreground">Total: {total}</div>
      </div>

      <div className="overflow-x-auto rounded-b-lg border border-t-0 border-border bg-card">
        <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-[900px] text-left text-xs">
          <TableHeader className="border-b border-border bg-background text-[11px] font-semibold uppercase tracking-wider text-primary">
            <TableRow>
              {["LEAVE DATES", "LEAVE TYPE", "STATUS", "REQUESTED BY", "ACTION TAKEN ON", "LEAVE NOTE", "REJECT/CANCELLATION REA"].map((h) => (
                <TableHead key={h} scope="col" className="px-4 py-3.5">{h}</TableHead>
              ))}
              <TableHead scope="col" className="px-4 py-3.5 text-center">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {isLoading || items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                  {isLoading ? "Loading leave requests..." : `No leave requests found for ${year}.`}
                </TableCell>
              </TableRow>
            ) : (
              items.map((row) => (
                <HistoryRow
                  key={row.id}
                  row={row}
                  menuOpen={menuOpenId === row.id}
                  onToggleMenu={() => setMenuOpenId((id) => (id === row.id ? null : row.id))}
                  onSelect={() => {
                    setMenuOpenId(null);
                    onSelect(row);
                  }}
                  onCancel={() => {
                    setMenuOpenId(null);
                    onCancel(row.id);
                  }}
                />
              ))
            )}
          </TableBody>
        </Table>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row">
          <span className="text-xs text-muted-foreground">
            {total === 0
              ? "0 to 0 of 0"
              : `${(page - 1) * HISTORY_PAGE_SIZE + 1} to ${Math.min(page * HISTORY_PAGE_SIZE, total)} of ${total}`}
          </span>
          <div className="flex items-center space-x-1.5 text-xs text-muted-foreground">
            <PageButton label="First page" disabled={page <= 1} onClick={() => setPage(1)}><ChevronsLeft className="size-4" /></PageButton>
            <PageButton label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft className="size-4" /></PageButton>
            <span className="px-2 font-medium text-foreground">Page {page} of {totalPages}</span>
            <PageButton label="Next page" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="size-4" /></PageButton>
            <PageButton label="Last page" disabled={page >= totalPages} onClick={() => setPage(totalPages)}><ChevronsRight className="size-4" /></PageButton>
          </div>
        </div>
      </div>
    </section>
  );
}
