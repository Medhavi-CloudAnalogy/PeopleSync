"use client";

import { useState } from "react";
import { Check, Clock, MessageSquare, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { LeaveRequest } from "@/hooks/leave/useLeave";
import { formatDateTimeDisplay, getCalendarBadge, getRelativeLeaveStatus } from "@/lib/leave";

interface Comment {
  id: string;
  author: string;
  timestamp: string;
  text: string;
}

const fullName = (p?: { firstName: string; lastName: string } | null) =>
  p ? `${p.firstName} ${p.lastName}`.trim() : "";

function Avatar({ text, className }: { text: string; className: string }) {
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full border border-border bg-muted font-semibold text-foreground ${className}`}>
      {text}
    </div>
  );
}

function TimelineItem({
  icon,
  title,
  time,
  note,
}: {
  icon: React.ReactNode;
  title: string;
  time: string;
  note?: string | null;
}) {
  return (
    <div className="flex items-start gap-3">
      {icon}
      <div>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-xs font-semibold text-foreground">{title}</span>
          <span className="text-[11px] text-muted-foreground">{time}</span>
        </div>
        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      </div>
    </div>
  );
}

function StatusIcon({ tone, children }: { tone: "rose" | "emerald" | "amber"; children: React.ReactNode }) {
  const toneClass = {
    rose: "border-destructive text-destructive",
    emerald: "border-success text-success",
    amber: "border-warning text-warning",
  }[tone];
  return <div className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border ${toneClass}`}>{children}</div>;
}

function StatusTimeline({ req, requester }: { req: LeaveRequest; requester: string }) {
  const reviewer = fullName(req.reviewedBy) || "Unknown reviewer";
  const actionAt = formatDateTimeDisplay(req.cancelledAt || req.reviewedAt || req.createdAt);

  if (req.status === "CANCELLED") {
    return (
      <TimelineItem
        icon={<StatusIcon tone="rose"><X className="size-3" strokeWidth={2.5} /></StatusIcon>}
        title={`Cancelled by ${requester}`}
        time={actionAt}
        note={req.cancelReason}
      />
    );
  }
  if (req.status === "APPROVED" || req.status === "REJECTED") {
    const approved = req.status === "APPROVED";
    return (
      <TimelineItem
        icon={
          <StatusIcon tone={approved ? "emerald" : "rose"}>
            {approved ? <Check className="size-3" strokeWidth={2.5} /> : <X className="size-3" strokeWidth={2.5} />}
          </StatusIcon>
        }
        title={`${approved ? "Approved" : "Rejected"} by ${reviewer}`}
        time={actionAt}
        note={req.reviewNote}
      />
    );
  }
  if (req.status === "PENDING") {
    return (
      <TimelineItem
        icon={<StatusIcon tone="amber"><Clock className="size-3" strokeWidth={2.5} /></StatusIcon>}
        title="Awaiting manager or HR review"
        time="Awaiting review"
      />
    );
  }
  return null;
}

export function LeaveRequestDrawer({ request, onClose }: { request: LeaveRequest; onClose: () => void }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState("");

  const requester = fullName(request.employee) || "Employee";
  const initials =
    requester.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "E";
  const requestedAt = formatDateTimeDisplay(request.createdAt || request.fromDate);
  const badge = getCalendarBadge(request.fromDate);
  const relative = getRelativeLeaveStatus(request.fromDate, request.toDate);

  const addComment = () => {
    const text = draft.trim();
    if (!text) return;
    setComments((prev) => [
      ...prev,
      { id: Date.now().toString(), author: requester, timestamp: formatDateTimeDisplay(new Date().toISOString()), text },
    ]);
    setDraft("");
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className="w-full gap-0 overflow-hidden border-border bg-background p-0 data-[side=right]:sm:max-w-[620px]"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <SheetTitle className="text-base font-medium tracking-wide text-foreground sm:text-lg">
            Leave Request Details
          </SheetTitle>
          <SheetClose asChild>
            <button type="button" aria-label="Close dialog" className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground">
              <X className="size-5" />
            </button>
          </SheetClose>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center gap-3.5 px-5 py-4">
              <Avatar text={initials} className="size-11 text-sm" />
              <div>
                <h3 className="text-sm font-semibold leading-tight text-foreground sm:text-base">{requester}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">Requested by {requester} on {requestedAt}</p>
              </div>
            </div>
            <div className="border-b border-border" />

            <div className="flex-1 space-y-5 p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <div className="w-[74px] shrink-0 overflow-hidden rounded-md border border-border bg-card text-center shadow-xs">
                  <div className="bg-primary/10 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">{badge.month}</div>
                  <div className="py-1 text-2xl font-bold text-foreground">{badge.day}</div>
                  <div className="pb-1.5 text-[10px] font-semibold uppercase text-muted-foreground">{badge.weekday}</div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground sm:text-base">
                    {request.days} {request.days === 1 ? "day" : "days"} of {request.leaveType?.name || "Earned Leave"}
                  </h4>
                  {relative && <p className="mt-1 text-xs text-muted-foreground">{relative}</p>}
                </div>
              </div>

              <p className="pt-1 text-xs font-medium text-foreground sm:text-sm">No teammates are on leave on this day</p>

              <div className="space-y-4 pt-1">
                <div className="flex items-start gap-3">
                  <Avatar text={initials} className="mt-0.5 size-6 text-[10px] sm:size-7" />
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-xs font-semibold text-foreground">{requester}</span>
                      <span className="text-[11px] text-muted-foreground">{requestedAt}</span>
                    </div>
                    <p className="mt-1 text-xs text-foreground/80">{request.reason || "Leave requested"}</p>
                  </div>
                </div>

                <StatusTimeline req={request} requester={requester} />

                {comments.map((c) => (
                  <div key={c.id} className="flex items-start gap-3">
                    <Avatar text={c.author.slice(0, 2).toUpperCase()} className="mt-0.5 size-6 text-[10px] sm:size-7" />
                    <div>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-xs font-semibold text-foreground">{c.author}</span>
                        <span className="text-[11px] text-muted-foreground">{c.timestamp}</span>
                      </div>
                      <p className="mt-1 text-xs text-foreground/80">{c.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto flex items-center border-t border-border bg-background/50">
              <input
                type="text"
                aria-label="Add comment"
                placeholder="Add comment"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    addComment();
                  }
                }}
                className="flex-1 bg-transparent px-5 py-3.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/70"
              />
              <div className="flex items-center justify-center border-l border-border px-4 py-2.5">
                <button
                  type="button"
                  aria-label="Send comment"
                  onClick={addComment}
                  className="rounded-md border border-border bg-card p-2 text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                >
                  <MessageSquare className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
