"use client";

import { useState } from "react";
import { CalendarDays, Check, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePendingGoalApprovals, useReviewGoalApproval } from "@/hooks/performance/usePerformance";
import { PerformanceEmpty, PerformanceError, PerformanceLoading } from "./PerformancePageStates";

function displayDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function ObjectiveApprovalQueue({ enabled }: { enabled: boolean }) {
  const approvals = usePendingGoalApprovals(enabled);
  const review = useReviewGoalApproval();
  const [rejectingGoal, setRejectingGoal] = useState<{ id: string; title: string } | null>(null);
  const [note, setNote] = useState("");

  async function submit(decision: "APPROVE" | "REJECT", goalId?: string) {
    const goal = decision === "REJECT"
      ? rejectingGoal
      : approvals.data?.find((item) => item.id === goalId);
    if (!goal) return;
    try {
      await review.mutateAsync({
        id: goal.id,
        decision,
        ...(decision === "REJECT" && note.trim() ? { note: note.trim() } : {}),
      });
      toast.success(decision === "APPROVE" ? "Objective approved." : "Objective rejected.");
      setRejectingGoal(null);
      setNote("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to review this objective.");
    }
  }

  if (approvals.isLoading) return <PerformanceLoading label="Loading objectives for review" />;
  if (approvals.error) {
    return <PerformanceError message={approvals.error.message} onRetry={() => void approvals.refetch()} />;
  }
  if (!approvals.data?.length) {
    return <PerformanceEmpty title="You're all caught up" detail="Objectives that need your review will appear here." />;
  }

  return (
    <>
      <section aria-label="Objectives awaiting approval" className="w-full space-y-3">
        <h1 className="text-xl font-semibold">Objectives awaiting approval</h1>
        {approvals.data.map((goal) => (
          <article key={goal.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <h2 className="text-base font-semibold">{goal.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {goal.employee ? `${goal.employee.firstName} ${goal.employee.lastName}` : "Employee"} · {goal.scope.toLowerCase()}
                </p>
                <p className="text-sm">{goal.description || goal.target}</p>
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  Due {displayDate(goal.dueAt)}
                </p>
                {goal.keyResults.length > 0 && (
                  <ul aria-label={`${goal.title} sub-objectives`} className="space-y-1 border-l border-border pl-4 text-sm">
                    {goal.keyResults.map((result) => (
                      <li key={result.id} className="flex items-center gap-2">
                        <span aria-hidden="true" className={result.completed ? "text-success" : "text-muted-foreground"}>
                          {result.completed ? "✓" : "○"}
                        </span>
                        {result.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={review.isPending}
                  onClick={() => {
                    setNote("");
                    setRejectingGoal({ id: goal.id, title: goal.title });
                  }}
                >
                  <X aria-hidden="true" />
                  Reject
                </Button>
                <Button
                  type="button"
                  disabled={review.isPending}
                  onClick={() => {
                    void submit("APPROVE", goal.id);
                  }}
                >
                  {review.isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Check aria-hidden="true" />}
                  Approve
                </Button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <Dialog
        open={Boolean(rejectingGoal)}
        onOpenChange={(open) => {
          if (!open && !review.isPending) {
            setRejectingGoal(null);
            setNote("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject objective?</DialogTitle>
            <DialogDescription>
              {rejectingGoal?.title} will be returned to the employee and will not contribute to progress until it is resubmitted and approved.
            </DialogDescription>
          </DialogHeader>
          <label className="block space-y-2 text-sm">
            <span>Review note <span className="text-muted-foreground">(optional)</span></span>
            <textarea
              aria-label="Review note"
              maxLength={500}
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2"
            />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={review.isPending} onClick={() => setRejectingGoal(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={review.isPending} onClick={() => void submit("REJECT")}>
              {review.isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <X aria-hidden="true" />}
              Reject objective
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
