"use client";

import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import type { FeedbackCategory, FeedbackVisibility } from "@/gql/graphql";
import { useEmployeeDirectory } from "@/hooks/directory/useDirectory";
import { useCreatePerformanceFeedback, usePerformanceFeedbackHistory } from "@/hooks/performance/usePerformance";
import { toast } from "sonner";
import { PerformanceEmpty, PerformanceError, PerformanceLoading } from "./PerformancePageStates";

const CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: "STRENGTH", label: "Strength" },
  { value: "IMPROVEMENT", label: "Improvement" },
  { value: "COLLABORATION", label: "Collaboration" },
  { value: "RECOGNITION", label: "Recognition" },
];

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export default function FeedbackPage() {
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [category, setCategory] = useState<FeedbackCategory>("RECOGNITION");
  const [visibility, setVisibility] = useState<FeedbackVisibility>("SHARED");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const historyQuery = usePerformanceFeedbackHistory();
  const directoryQuery = useEmployeeDirectory({ page: 1, pageSize: 50, search: employeeSearch || undefined, status: "ACTIVE" });
  const createFeedback = useCreatePerformanceFeedback();
  const history = historyQuery.data ?? [];
  const employees = directoryQuery.data?.items ?? [];

  const submit = async () => {
    if (!recipientId) {
      setFormError("Select a colleague to receive this feedback.");
      return;
    }
    if (!message.trim()) {
      setFormError("Enter feedback before submitting.");
      return;
    }
    try {
      await createFeedback.mutateAsync({ input: { recipientId, category, visibility, message: message.trim() } });
      toast.success("Feedback shared.");
      setRecipientId("");
      setMessage("");
      setFormError("");
      void historyQuery.refetch();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unable to share feedback.";
      setFormError(errorMessage);
      toast.error(errorMessage);
    }
  };

  if (historyQuery.isLoading) return <PerformanceLoading label="Loading feedback" />;
  if (historyQuery.error) return <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"><PerformanceError message={historyQuery.error.message} onRetry={() => void historyQuery.refetch()} /></main>;

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
      <PageHeader title="Feedback" description="Share actionable feedback and review feedback visible to you." />
      <section className="mb-5 rounded-lg border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">Share feedback</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm"><span className="font-medium">Find colleague</span><input aria-label="Search colleagues" value={employeeSearch} onChange={(event) => setEmployeeSearch(event.target.value)} placeholder="Search by name or email" className="h-9 w-full rounded-md border border-input bg-background px-3" /></label>
          <label className="block space-y-1.5 text-sm"><span className="font-medium">Recipient</span><select aria-label="Feedback recipient" value={recipientId} onChange={(event) => setRecipientId(event.target.value)} className="w-full"><option value="">Select a colleague</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName} · {employee.department}</option>)}</select></label>
          <label className="block space-y-1.5 text-sm"><span className="font-medium">Category</span><select aria-label="Feedback category" value={category} onChange={(event) => setCategory(event.target.value as FeedbackCategory)} className="w-full">{CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label className="block space-y-1.5 text-sm"><span className="font-medium">Visibility</span><select aria-label="Feedback visibility" value={visibility} onChange={(event) => setVisibility(event.target.value as FeedbackVisibility)} className="w-full"><option value="SHARED">Shared</option><option value="PRIVATE">Private</option></select></label>
          <label className="block space-y-1.5 text-sm sm:col-span-2"><span className="font-medium">Feedback</span><textarea aria-label="Feedback message" value={message} onChange={(event) => { setMessage(event.target.value); setFormError(""); }} rows={4} maxLength={4000} placeholder="Be specific, constructive, and focused on observable behavior." className="w-full rounded-md border border-input bg-background px-3 py-2" /><span className="text-xs text-muted-foreground">{message.length}/4000</span></label>
        </div>
        {directoryQuery.error && <p role="alert" className="mt-3 text-sm text-destructive">{directoryQuery.error.message}</p>}
        {directoryQuery.data && directoryQuery.data.total > employees.length && <p className="mt-2 text-xs text-muted-foreground">Showing {employees.length} matching active colleagues. Refine the search to find others.</p>}
        {formError && <p role="alert" className="mt-3 text-sm text-destructive">{formError}</p>}
        <div className="mt-4 flex justify-end"><Button onClick={() => void submit()} disabled={createFeedback.isPending}>{createFeedback.isPending ? "Sharing..." : "Share feedback"}</Button></div>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-3"><h2 className="font-semibold">Feedback history</h2><p className="mt-1 text-sm text-muted-foreground">Only feedback permitted by your organization’s visibility rules is shown.</p></div>
        {history.length === 0 ? <PerformanceEmpty title="No feedback yet" detail="Feedback shared with or received by you will appear here." /> : (
          <ul className="divide-y divide-border">
            {history.map((item) => (
              <li key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-secondary px-2.5 py-1 text-xs">{item.category.replaceAll("_", " ")}</span><span className="text-xs text-muted-foreground">{item.visibility.toLowerCase()} · {dateLabel(item.createdAt)}</span></div>
                <p className="mt-3 whitespace-pre-wrap text-sm">{item.message}</p>
                <p className="mt-2 text-xs text-muted-foreground">From {item.sender.firstName} {item.sender.lastName} to {item.recipient.firstName} {item.recipient.lastName}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
