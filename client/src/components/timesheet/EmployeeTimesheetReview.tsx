"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Check, LoaderCircle, X } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useEmployeeTimesheet, useReviewTimesheet } from "@/hooks/timesheets/useTimesheet";
import type { Timesheet } from "@/hooks/timesheets/useTimesheet";
import { formatMinutes, mondayOf } from "@/lib/timesheet";
import {
  ReviewTimesheetGrid,
  ReviewWeekNavigator,
  TimesheetStatusBadge,
  TimesheetTotalsStrip,
} from "./ReviewTimesheetComponents";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";

type Row = Timesheet["rows"][number];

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

function entryDays(row: Row) {
  return [...new Set(row.entries.filter((entry) => entry.status === "SUBMITTED").map((entry) => entry.date))];
}

function submittedMinutes(row: Row) {
  return row.entries
    .filter((entry) => entry.status === "SUBMITTED")
    .reduce((total, entry) => total + entry.minutes, 0);
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(value),
  );
}

function StatusText({ row }: { row: Row }) {
  if (row.entries.some((entry) => entry.status === "SUBMITTED")) {
    return <span className="text-xs text-muted-foreground">Awaiting review by another approver</span>;
  }

  const rejected = row.entries.filter((entry) => entry.status === "REJECTED");
  if (rejected.length) {
    const last = rejected[rejected.length - 1];
    return (
      <div className="space-y-1 text-right text-xs">
        <p className="font-medium text-destructive">Rejected</p>
        <p className="text-muted-foreground">
          {last.reviewedBy ? `${last.reviewedBy.firstName} ${last.reviewedBy.lastName ?? ""}`.trim() : "Reviewer"}
          {last.reviewedAt ? ` · ${displayDate(last.reviewedAt)}` : ""}
        </p>
        {last.reviewNote && <p className="max-w-56 text-muted-foreground">{last.reviewNote}</p>}
      </div>
    );
  }

  const approved = row.entries.filter((entry) => entry.status === "APPROVED");
  if (approved.length) {
    const last = approved[approved.length - 1];
    return (
      <div className="space-y-1 text-right text-xs">
        <p className="font-medium text-primary">Approved</p>
        <p className="text-muted-foreground">
          {last.reviewedBy ? `${last.reviewedBy.firstName} ${last.reviewedBy.lastName ?? ""}`.trim() : "Reviewer"}
          {last.reviewedAt ? ` · ${displayDate(last.reviewedAt)}` : ""}
        </p>
      </div>
    );
  }

  return <span className="text-xs text-muted-foreground">No review pending</span>;
}

export default function EmployeeTimesheetReview({
  employeeId,
  initialWeek,
  employeeName,
  employeeCode,
  initialPage,
  initialSearch,
}: {
  employeeId: string;
  initialWeek?: string;
  employeeName?: string;
  employeeCode?: string;
  initialPage?: string;
  initialSearch?: string;
}) {
  const router = useRouter();
  const [weekStart, setWeekStart] = useState(() => normalizedWeek(initialWeek));
  const [approveRow, setApproveRow] = useState<Row | null>(null);
  const [rejectRow, setRejectRow] = useState<Row | null>(null);
  const [note, setNote] = useState("");
  const query = useEmployeeTimesheet(employeeId, weekStart);
  const review = useReviewTimesheet();

  const listHref = (() => {
    const params = new URLSearchParams({ week: weekStart });
    if (initialPage && initialPage !== "1") params.set("page", initialPage);
    if (initialSearch) params.set("q", initialSearch);
    return `/timesheets/team?${params.toString()}`;
  })();

  function changeWeek(nextWeek: string) {
    const normalized = normalizedWeek(nextWeek);
    setWeekStart(normalized);
    const params = new URLSearchParams(window.location.search);
    params.set("week", normalized);
    router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false });
  }

  async function submitReview(row: Row, approve: boolean, rejectionNote?: string) {
    try {
      await review.mutateAsync({
        employeeId,
        weekStart,
        taskId: row.task.id,
        approve,
        ...(rejectionNote ? { note: rejectionNote } : {}),
      });
      setApproveRow(null);
      setRejectRow(null);
      setNote("");
      toast.success(approve ? `${row.task.name} approved.` : `${row.task.name} rejected.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not review this timesheet.");
    }
  }

  const forbidden =
    query.error instanceof Error &&
    /forbidden|access|not found|unknown employee|can't view/i.test(query.error.message);

  if (query.isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8" role="status">
        <ListSkeleton label="Loading employee timesheet" rows={5} />
      </div>
    );
  }

  if (query.error || !query.data) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Button asChild variant="outline" size="sm"><Link href={listHref}><ArrowLeft className="size-4" />Back to team timesheets</Link></Button>
        <div role="alert" className="rounded-xl border border-border bg-card p-8 text-center">
          <h1 className="text-lg font-semibold">
            {forbidden ? "You don't have access to this timesheet" : "Could not load this timesheet"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {forbidden ? "This employee is outside your timesheet review scope." : query.error?.message ?? "Please try again."}
          </p>
          {!forbidden && <Button className="mt-4" variant="outline" onClick={() => query.refetch()}>Retry</Button>}
        </div>
      </div>
    );
  }

  const timesheet = query.data;
  const displayName = employeeName?.trim() || "Employee timesheet";
  const nothingSubmitted = timesheet.rows.length === 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-4">
        <Button asChild variant="ghost" size="sm" className="w-fit px-0 text-muted-foreground hover:text-foreground">
          <Link href={listHref}><ArrowLeft className="size-4" />Back to team timesheets</Link>
        </Button>
        <PageHeader
          title={displayName}
          description={employeeCode ? `Employee code ${employeeCode}` : "Read-only timesheet review"}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <ReviewWeekNavigator weekStart={weekStart} onChange={changeWeek} />
              <TimesheetStatusBadge status={timesheet.status} />
            </div>
          }
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <TimesheetTotalsStrip timesheet={timesheet} />
        {nothingSubmitted ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
            <p className="font-medium">Nothing submitted for this week</p>
            <p className="mt-1 text-sm text-muted-foreground">No timesheet entries are available to review.</p>
          </div>
        ) : (
          <ReviewTimesheetGrid
            timesheet={timesheet}
            actions={(row) => {
              if (!row.canReview) return <div className="flex justify-end"><StatusText row={row} /></div>;
              const days = entryDays(row);
              const minutes = submittedMinutes(row);
              return (
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={review.isPending}
                    onClick={() => setApproveRow(row)}
                  >
                    {review.isPending && approveRow?.task.id === row.task.id
                      ? <LoaderCircle className="size-4 animate-spin" />
                      : <Check className="size-4" />}
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={review.isPending}
                    onClick={() => { setNote(""); setRejectRow(row); }}
                  >
                    {review.isPending && rejectRow?.task.id === row.task.id
                      ? <LoaderCircle className="size-4 animate-spin" />
                      : <X className="size-4" />}
                    Reject
                  </Button>

                  {approveRow?.task.id === row.task.id && (
                    <AlertDialog open onOpenChange={(open) => { if (!open && !review.isPending) setApproveRow(null); }}>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Approve timesheet entries?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Approve <span className="font-medium text-foreground">{row.task.name}</span> for{" "}
                            {days.length} {days.length === 1 ? "day" : "days"} ({formatMinutes(minutes)} hours) this week?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={review.isPending}>Cancel</AlertDialogCancel>
                          <Button type="button" disabled={review.isPending} onClick={() => void submitReview(row, true)}>
                            {review.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
                            Confirm approval
                          </Button>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  {rejectRow?.task.id === row.task.id && (
                    <Dialog open onOpenChange={(open) => { if (!open && !review.isPending) setRejectRow(null); }}>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reject timesheet entries</DialogTitle>
                          <DialogDescription>
                            Add a comment for {row.task.name}. This applies to the submitted entries in this task for the selected week.
                          </DialogDescription>
                        </DialogHeader>
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (note.trim().length >= 3 && note.length <= 500) {
                              void submitReview(row, false, note.trim());
                            }
                          }}
                          className="space-y-2"
                        >
                          <label htmlFor="timesheet-reject-note" className="text-sm font-medium">Comment</label>
                          <Textarea
                            id="timesheet-reject-note"
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            minLength={3}
                            maxLength={500}
                            required
                            aria-describedby="timesheet-reject-help timesheet-reject-count"
                            aria-invalid={note.length > 0 && note.trim().length < 3}
                            placeholder="Explain what needs to be corrected"
                            rows={4}
                            disabled={review.isPending}
                          />
                          <div className="flex items-start justify-between gap-3 text-xs">
                            <p id="timesheet-reject-help" className={note.length > 0 && note.trim().length < 3 ? "text-destructive" : "text-muted-foreground"}>
                              {note.length > 0 && note.trim().length < 3
                                ? "Enter at least 3 non-whitespace characters."
                                : "A comment of at least 3 characters is required."}
                            </p>
                            <span id="timesheet-reject-count" className="shrink-0 text-muted-foreground">{note.length}/500</span>
                          </div>
                          <DialogFooter>
                            <Button type="button" variant="outline" disabled={review.isPending} onClick={() => setRejectRow(null)}>Cancel</Button>
                            <Button type="submit" variant="destructive" disabled={review.isPending || note.trim().length < 3 || note.length > 500}>
                              {review.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <X className="size-4" />}
                              Reject entries
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              );
            }}
          />
        )}
      </section>
    </div>
  );
}
