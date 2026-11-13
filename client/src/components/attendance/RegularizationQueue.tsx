"use client";

import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/auth/useMe";
import { useRegularizationQueue, useReviewRegularization, type RegularizationStatus } from "@/hooks/attendance/useRegularization";
import { formatTime } from "@/lib/attendance";
import { REVIEWER_ROLES } from "@/lib/roles";

const PAGE_SIZE = 20;

export default function RegularizationQueue({ initialStatus = "PENDING" }: { initialStatus?: RegularizationStatus }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<RegularizationStatus>(initialStatus);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const me = useMe();
  const canReview = !!me.data && REVIEWER_ROLES.includes(me.data.role);
  const queue = useRegularizationQueue({ page, pageSize: PAGE_SIZE, status }, canReview);
  const review = useReviewRegularization();

  async function decide(id: string, approve: boolean) {
    const note = (notes[id] ?? "").trim();
    if (!approve && note.length < 3) {
      setError("Enter a rejection note of at least 3 characters.");
      return;
    }
    setError(null);
    try {
      await review.mutateAsync({ id, approve, ...(note && { note }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not review the request.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader title="Attendance regularization review" description="Review attendance requests within your approval scope." />
      {me.isLoading && <p>Loading your access...</p>}
      {me.isError && <p role="alert">Could not load your access. Please refresh the page.</p>}
      {!me.isLoading && !me.isError && !canReview && <p role="alert">You do not have access to review regularization requests.</p>}
      {canReview && (
        <>
          <label className="flex items-center gap-2 text-sm">
            Status
            <select className="rounded border border-input bg-background p-2" value={status} onChange={(event) => {
              setStatus(event.target.value as RegularizationStatus);
              setPage(1);
            }}>
              <option value="PENDING">Pending</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REJECTED">Rejected</option>
              <option value="APPROVED">Approved</option>
            </select>
          </label>
          {queue.isLoading && <p>Loading requests...</p>}
          {queue.isError && <div role="alert">Could not load requests: {queue.error.message} <Button variant="outline" onClick={() => void queue.refetch()}>Retry</Button></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!queue.isLoading && !queue.isError && queue.data?.items.length === 0 && <p>No {status.toLowerCase()} requests.</p>}
          {!queue.isError && queue.data?.items.map((item) => (
            <article key={item.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <h2 className="font-semibold">{item.employee.firstName} {item.employee.lastName} ({item.employee.employeeCode})</h2>
              <p className="text-sm">Date: {item.date} · {item.status}</p>
              <p className="text-sm">Requested times: {item.entries.map((entry) => `${formatTime(entry.clockIn)} - ${formatTime(entry.clockOut)}`).join(", ")} (company time)</p>
              <p className="text-sm">Reason: {item.reason}</p>
              {item.reviewNote && <p className="text-sm">Review note: {item.reviewNote}</p>}
              {item.status === "PENDING" && (
                <>
                  <label className="block text-sm" htmlFor={`note-${item.id}`}>Review note (required to reject)</label>
                  <Textarea id={`note-${item.id}`} maxLength={500} value={notes[item.id] ?? ""} onChange={(event) => setNotes({ ...notes, [item.id]: event.target.value })} />
                  <div className="flex gap-2">
                    <Button disabled={review.isPending} onClick={() => void decide(item.id, true)}>Approve</Button>
                    <Button disabled={review.isPending} variant="outline" onClick={() => void decide(item.id, false)}>Reject</Button>
                  </div>
                </>
              )}
            </article>
          ))}
          {queue.data && queue.data.total > 0 && <Pagination page={page} pageSize={queue.data.pageSize} total={queue.data.total} onPage={setPage} />}
        </>
      )}
    </div>
  );
}
