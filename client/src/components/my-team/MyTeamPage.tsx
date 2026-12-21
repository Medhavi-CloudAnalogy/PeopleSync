"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useMyTeamSummary } from "@/hooks/directory/useMyTeam";
import { companyToday } from "@/lib/attendance";
import {
  getTodayAttendanceCounts,
  getTodayExpectedMembers,
  getTodayLeaveMemberIds,
  getTodayNotInMembers,
  createMyTeamLookups,
} from "@/lib/my-team";
import TeamAttendanceCalendar from "./TeamAttendanceCalendar";
import TeamMemberCard from "./TeamMemberCard";

function initials(member: { firstName: string; lastName: string }) {
  return `${member.firstName.slice(0, 1)}${member.lastName.slice(0, 1)}`.toUpperCase();
}

function SummaryStat({
  label,
  value,
  accent,
  detail,
}: {
  label: string;
  value: number | string;
  accent: string;
  detail?: string;
}) {
  return (
    <article className="min-h-[82px] rounded-md border border-border bg-card p-3">
      <div className="flex h-full items-center gap-3">
        <span className={`h-12 w-0.5 shrink-0 rounded-full ${accent}`} />
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-0.5 text-xl font-semibold leading-6">{value}</p>
          {detail && <p className="text-[10px] text-muted-foreground">{detail}</p>}
        </div>
      </div>
    </article>
  );
}

export default function MyTeamPage() {
  const [month, setMonth] = useState(() => companyToday().slice(0, 7));
  const query = useMyTeamSummary(month);
  const summary = query.data;
  const lookups = useMemo(() => summary && createMyTeamLookups(summary), [summary]);
  const leaveIds = summary ? getTodayLeaveMemberIds(summary) : new Set<string>();

  const membersOnLeave = summary
    ? summary.members.filter((member) => leaveIds.has(member.id))
    : [];
  const expectedMembers = summary && lookups ? getTodayExpectedMembers(summary, leaveIds, lookups) : [];
  const notInMembers = summary && lookups ? getTodayNotInMembers(summary, leaveIds, lookups) : [];
  const counts = summary && lookups ? getTodayAttendanceCounts(summary, lookups) : { onTime: 0, late: 0, remote: 0 };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-4 py-4 sm:px-6 lg:px-8">
      <div className="border-b border-border">
        <h1 className="w-fit border-b-2 border-primary px-1 pb-2 text-[11px] font-semibold uppercase tracking-wide text-foreground">
          Summary
        </h1>
      </div>

      {query.isLoading && (
        <div role="status" className="grid gap-3 md:grid-cols-2" aria-label="Loading team summary">
          <div className="h-24 animate-pulse rounded-md border border-border bg-card" />
          <div className="h-24 animate-pulse rounded-md border border-border bg-card" />
        </div>
      )}
      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-card p-4 text-sm">
          <span className="flex items-center gap-2 text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            {query.error.message || "Could not load your team summary."}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className="size-4" /> Retry
          </Button>
        </div>
      )}

      {summary && lookups && (
        <>
          <section aria-label="Today's team attendance" className="grid gap-3 md:grid-cols-2">
            <article className="min-h-[100px] rounded-md border border-border bg-card p-3">
              <h2 className="text-sm font-semibold">Who is on leave today</h2>
              {membersOnLeave.length ? (
                <ul className="mt-2 flex flex-wrap gap-3">
                  {membersOnLeave.map((member) => (
                    <li key={member.id} className="flex max-w-36 items-center gap-2">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chart-5/20 text-[10px] font-semibold text-chart-5">
                        {initials(member)}
                      </span>
                      <span className="truncate text-[11px]" title={member.fullName}>{member.fullName}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">No team members are on leave today.</p>
              )}
            </article>

            <article className="min-h-[100px] rounded-md border border-border bg-card p-3">
              <h2 className="text-sm font-semibold">Not in yet today</h2>
              <div className={`mt-2 rounded-sm border px-3 py-2 text-[11px] ${notInMembers.length ? "border-warning/70 bg-warning/5 text-warning" : "border-orange-500/70 bg-orange-500/5 text-orange-600 dark:text-orange-300"}`}>
                {notInMembers.length
                  ? `Not clocked in: ${notInMembers.map((member) => member.fullName).join(", ")}`
                  : expectedMembers.length === 0
                    ? "No team members are expected in today."
                    : "All team members are already in."}
              </div>
            </article>
          </section>

          <section aria-label="Today's team attendance statistics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <SummaryStat label="Employees On Time today" value={counts.onTime} accent="bg-chart-2" />
            <SummaryStat label="Late Arrivals today" value={counts.late} accent="bg-chart-5" />
            <SummaryStat
              label="Work from Home / On Duty today"
              value="—"
              accent="bg-chart-1"
              detail="Not tracked in attendance records"
            />
            <SummaryStat label="Remote Clock-ins today" value={counts.remote} accent="bg-chart-3" />
          </section>

          <TeamAttendanceCalendar
            summary={summary}
            month={month}
            onMonthChange={setMonth}
          />

          <section aria-labelledby="team-members-heading" className="space-y-3">
            <h2 id="team-members-heading" className="text-base font-semibold">
              Peers ({summary.members.length})
            </h2>
            {summary.members.length ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {summary.members.map((member) => (
                  <TeamMemberCard key={member.id} member={member} summary={summary} lookups={lookups} />
                ))}
              </div>
            ) : (
              <p className="rounded-md border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                No employees are assigned to your team yet.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
