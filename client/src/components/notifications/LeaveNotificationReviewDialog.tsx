"use client";

import { useState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLeaveRequest, useReviewLeave } from "@/hooks/leave/useLeave";
import type { AppNotification } from "@/hooks/useNotifications";

function displayDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function LeaveNotificationReviewDialog({
  notification,
  onOpenChange,
}: {
  notification: AppNotification | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [note, setNote] = useState("");
  const request = useLeaveRequest(notification?.entityId ?? null, Boolean(notification));
  const review = useReviewLeave();
  const row = request.data;

  function submit(decision: "APPROVE" | "REJECT") {
    if (!row) return;
    review.mutate(
      {
        id: row.id,
        decision,
        ...(note.trim() ? { note: note.trim() } : {}),
      },
      {
        onSuccess: () => {
          setNote("");
          onOpenChange(false);
        },
      },
    );
  }

  function close(open: boolean) {
    if (!open && !review.isPending) {
      setNote("");
      review.reset();
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={Boolean(notification)} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Leave request</DialogTitle>
          <DialogDescription>
            Review the request details, then approve or reject it.
          </DialogDescription>
        </DialogHeader>

        {request.isLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Loading leave request...
          </div>
        ) : request.isError || !row ? (
          <div className="space-y-3 py-4">
            <p role="alert" className="text-sm text-destructive">
              This leave request could not be loaded. You may not have permission to review it, or it may no longer be available.
            </p>
            <Button type="button" variant="outline" onClick={() => void request.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Employee</dt>
                <dd className="mt-1 font-medium">{row.employee.firstName} {row.employee.lastName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Leave type</dt>
                <dd className="mt-1 font-medium">{row.leaveType.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">From</dt>
                <dd className="mt-1 font-medium">{displayDate(row.fromDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">To</dt>
                <dd className="mt-1 font-medium">{displayDate(row.toDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Duration</dt>
                <dd className="mt-1 font-medium">{row.days} {row.days === 1 ? "day" : "days"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd className="mt-1 font-medium capitalize">{row.status.toLowerCase()}</dd>
              </div>
              {row.halfDay && (
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">Half day</dt>
                  <dd className="mt-1 font-medium">
                    {row.halfDay === "FIRST_HALF" ? "First half" : "Second half"}
                  </dd>
                </div>
              )}
              <div className="col-span-2 min-w-0">
                <dt className="text-xs text-muted-foreground">Reason</dt>
                <dd className="mt-1 whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">{row.reason}</dd>
              </div>
            </dl>

            {row.status === "PENDING" ? (
              <>
                <label htmlFor="leave-review-note" className="block text-sm font-medium">
                  Note <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="leave-review-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Add a note for the employee"
                  className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                />
              </>
            ) : (
              <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                This request has already been reviewed.
              </p>
            )}
          </div>
        )}

        {review.isError && (
          <p role="alert" className="text-sm text-destructive">
            {review.error instanceof Error
              ? review.error.message
              : "The leave request could not be reviewed. Please try again."}
          </p>
        )}

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={review.isPending}
            onClick={() => close(false)}
          >
            Close
          </Button>
          {row?.status === "PENDING" && (
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="destructive"
                disabled={review.isPending || request.isLoading}
                onClick={() => submit("REJECT")}
              >
                {review.isPending ? <LoaderCircle className="animate-spin" /> : <X />}
                Reject
              </Button>
              <Button
                type="button"
                disabled={review.isPending || request.isLoading}
                onClick={() => submit("APPROVE")}
              >
                {review.isPending ? <LoaderCircle className="animate-spin" /> : <Check />}
                Approve
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
