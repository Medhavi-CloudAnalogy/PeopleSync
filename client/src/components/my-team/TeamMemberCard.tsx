"use client";

import { Mail, MapPin, Phone, Users } from "lucide-react";
import type { MyTeamSummary } from "@/hooks/directory/useMyTeam";
import { getTeamAttendance, getTeamLeave, isTeamHoliday, type MyTeamLookups } from "@/lib/my-team";

export default function TeamMemberCard({
  member,
  summary,
  lookups,
}: {
  member: MyTeamSummary["members"][number];
  summary: MyTeamSummary;
  lookups: MyTeamLookups;
}) {
  const attendance = getTeamAttendance(summary, member.id, summary.today, lookups);
  const leave = getTeamLeave(summary, member.id, summary.today, lookups);
  const holiday = isTeamHoliday(summary, member.id, summary.today, lookups) || attendance?.status === "HOLIDAY";
  const status = leave || attendance?.status === "ON_LEAVE"
    ? { label: "LEAVE", className: "bg-chart-5 text-white" }
    : holiday
      ? { label: "HOLIDAY", className: "bg-lime-600 text-white" }
      : attendance?.clockedIn
        ? attendance.remoteClockIn
          ? { label: "REMOTE", className: "bg-chart-2 text-white" }
          : { label: "IN", className: "bg-success text-success-foreground" }
        : { label: "OUT", className: "bg-destructive text-destructive-foreground" };

  return (
    <article className="flex min-h-[168px] gap-3 rounded-md border border-border bg-card p-3 sm:gap-4 sm:p-4">
      <div className="flex size-14 shrink-0 items-center justify-center self-start rounded-full bg-primary/15 text-base font-semibold text-foreground sm:size-16">
        {member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold" title={member.fullName}>{member.fullName}</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground" title={member.designation}>{member.designation}</p>
          </div>
          <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${status.className}`}>{status.label}</span>
        </div>
        <div className="mt-3 space-y-1.5 text-[11px] text-muted-foreground">
          <p className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{member.location}</span>
          </p>
          <p className="flex min-w-0 items-center gap-1.5">
            <Users className="size-3 shrink-0" />
            <span className="truncate">Department: {member.department}{member.team ? ` > ${member.team}` : ""}</span>
          </p>
          <a className="flex min-w-0 items-center gap-1.5 hover:text-foreground" href={`mailto:${member.workEmail}`}>
            <Mail className="size-3 shrink-0" />
            <span className="truncate">{member.workEmail}</span>
          </a>
          {member.phone && (
            <a className="flex min-w-0 items-center gap-1.5 hover:text-foreground" href={`tel:${member.phone}`}>
              <Phone className="size-3 shrink-0" />
              <span className="truncate">Mobile: {member.phone}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
