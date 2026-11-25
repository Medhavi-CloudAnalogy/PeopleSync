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
import type { MyPerformanceGoalsQuery } from "@/gql/graphql";
import {
  usePendingGoalApprovals,
  usePendingGoalChangeRequests,
  useReviewGoalApproval,
  useReviewGoalChangeRequest,
} from "@/hooks/performance/usePerformance";
import { PerformanceEmpty, PerformanceError, PerformanceLoading } from "./PerformancePageStates";

type Goal = MyPerformanceGoalsQuery["myGoals"][number];
type ReviewTarget = { id: string; title: string; kind: "goal" | "change" } | null;
type ApprovalRequest = NonNullable<ReturnType<typeof usePendingGoalChangeRequests>["data"]>[number];

function displayDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function requestDescription(request: ApprovalRequest) {
  if (request.type === "DELETE_GOAL") return "Delete this objective";
  if (request.type === "DELETE_KEY_RESULT") return `Delete sub-objective: ${request.keyResultName ?? "Sub-objective"}`;
  if (!request.requestedChanges) return "Review requested changes";
  try {
    const changes = JSON.parse(request.requestedChanges) as Record<string, unknown>;
    const fields = Object.keys(changes).join(", ");
    return `Requested changes: ${fields || "objective details"}`;
  } catch {
    return "Review requested changes";
  }
}

function ObjectivePreview({ goal }: { goal: Goal }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-[minmax(240px,1fr)_150px_180px_140px] gap-3 bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground">
          <span>Objective / sub-objective</span><span>Owner</span><span>Timeframe</span><span>Progress</span>
        </div>
        <div className="grid min-h-12 grid-cols-[minmax(240px,1fr)_150px_180px_140px] items-center gap-3 border-t border-border px-4 py-2 text-sm">
          <span className="font-medium">{goal.title}</span>
          <span>{goal.employee ? `${goal.employee.firstName} ${goal.employee.lastName}` : "Organization"}</span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays aria-hidden="true" className="size-3.5" />Due {displayDate(goal.dueAt)}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${goal.progress}%` }} />
            </span>
            <span className="tabular-nums">{goal.progress}%</span>
          </span>
        </div>
        {goal.keyResults.map((result) => (
          <div key={result.id} className="grid min-h-12 grid-cols-[minmax(240px,1fr)_150px_180px_140px] items-center gap-3 border-t border-border px-4 py-2 text-sm">
            <span className="truncate pl-7">{result.name}</span>
            <span>{result.details.employee ? `${result.details.employee.firstName} ${result.details.employee.lastName}` : "Organization"}</span>
            <span className="text-muted-foreground">Due {displayDate(result.details.dueAt)}</span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-success" style={{ width: `${result.details.progress}%` }} />
              </span>
              <span className="tabular-nums">{result.details.progress}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ObjectiveApprovalQueue({ enabled }: { enabled: boolean }) {
  const approvals = usePendingGoalApprovals(enabled);
  const requests = usePendingGoalChangeRequests(enabled);
  const review = useReviewGoalApproval();
  const reviewRequest = useReviewGoalChangeRequest();
  const [rejectingItem, setRejectingItem] = useState<ReviewTarget>(null);
  const [note, setNote] = useState("");
  const isPending = review.isPending || reviewRequest.isPending;

  async function submit(decision: "APPROVE" | "REJECT", targetId?: string, kind: "goal" | "change" = "goal") {
    const target = decision === "REJECT"
      ? rejectingItem
      : targetId
        ? { id: targetId, title: "", kind }
        : null;
    if (!target) return;
    try {
      const input = {
        id: target.id,
        decision,
        ...(decision === "REJECT" && note.trim() ? { note: note.trim() } : {}),
      };
      if (target.kind === "change") {
        await reviewRequest.mutateAsync(input);
      } else {
        await review.mutateAsync(input);
      }
      const objectName = target.kind === "change" ? "Change request" : "Objective";
      toast.success(decision === "APPROVE" ? `${objectName} approved.` : `${objectName} rejected.`);
      setRejectingItem(null);
      setNote("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to review this item.");
    }
  }

  if (approvals.isLoading || requests.isLoading) return <PerformanceLoading label="Loading objectives for review" />;
  if (approvals.error) {
    return <PerformanceError message={approvals.error.message} onRetry={() => void approvals.refetch()} />;
  }
  if (requests.error) {
    return <PerformanceError message={requests.error.message} onRetry={() => void requests.refetch()} />;
  }
  const pendingGoals = approvals.data ?? [];
  const pendingRequests = requests.data ?? [];
  if (!pendingGoals.length && !pendingRequests.length) {
    return <PerformanceEmpty title="You're all caught up" detail="Objectives that need your review will appear here." />;
  }

  return (
    <>
      <section aria-label="Objectives awaiting approval" className="w-full space-y-4">
        <h1 className="text-xl font-semibold">Objectives awaiting approval</h1>
        {pendingGoals.map((goal) => (
          <article key={goal.id} className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">{goal.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {goal.employee ? `${goal.employee.firstName} ${goal.employee.lastName}` : "Employee"} · {goal.scope.toLowerCase()}
                </p>
                <p className="mt-1 text-sm">{goal.description || goal.target}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button type="button" variant="outline" disabled={isPending} onClick={() => {
                  setNote("");
                  setRejectingItem({ id: goal.id, title: goal.title, kind: "goal" });
                }}>
                  <X aria-hidden="true" />Reject
                </Button>
                <Button type="button" disabled={isPending} onClick={() => void submit("APPROVE", goal.id)}>
                  {isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Check aria-hidden="true" />}
                  Approve
                </Button>
              </div>
            </div>
            <ObjectivePreview goal={goal} />
          </article>
        ))}
        {pendingRequests.length > 0 && (
          <section aria-label="Objective changes awaiting approval" className="space-y-3">
            <h2 className="text-lg font-semibold">Objective changes awaiting approval</h2>
            {pendingRequests.map((request) => (
              <article key={request.id} className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">{request.goal.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Requested by {request.requester ? `${request.requester.firstName} ${request.requester.lastName}` : "Employee"} · {displayDate(request.createdAt)}
                    </p>
                    <p className="mt-1 text-sm">{requestDescription(request)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button type="button" variant="outline" disabled={isPending} onClick={() => {
                      setNote("");
                      setRejectingItem({ id: request.id, title: request.goal.title, kind: "change" });
                    }}>
                      <X aria-hidden="true" />Reject
                    </Button>
                    <Button type="button" disabled={isPending} onClick={() => void submit("APPROVE", request.id, "change")}>
                      {isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Check aria-hidden="true" />}
                      Approve
                    </Button>
                  </div>
                </div>
                <ObjectivePreview goal={request.goal} />
              </article>
            ))}
          </section>
        )}
      </section>

      <Dialog
        open={Boolean(rejectingItem)}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setRejectingItem(null);
            setNote("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {rejectingItem?.kind === "change" ? "objective change" : "objective"}?</DialogTitle>
            <DialogDescription>
              {rejectingItem?.title} will remain unchanged and the employee will be notified.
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
            <Button type="button" variant="outline" disabled={isPending} onClick={() => setRejectingItem(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={isPending} onClick={() => void submit("REJECT")}>
              {isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <X aria-hidden="true" />}
              {rejectingItem?.kind === "change" ? "Reject change request" : "Reject objective"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
