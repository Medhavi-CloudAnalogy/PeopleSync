"use client";

import { useState } from "react";
import RegularizeDialog, { type RegularizeTarget } from "@/components/attendance/RegularizeDialog";
import { ActionsCard } from "@/components/attendance/logs/ActionsCard";
import { AttendanceLogSection } from "@/components/attendance/logs/AttendanceLogSection";
import { AttendanceStatsCard } from "@/components/attendance/logs/AttendanceStatsCard";
import { TimingsCard } from "@/components/attendance/logs/TimingsCard";
import { useClockIn, useClockOut, useMyAttendanceToday, useWorkedTime } from "@/hooks/attendance/useAttendance";
import { companyToday } from "@/lib/attendance";

export default function AttendanceLogsPage() {
  const today = companyToday();
  const [regularizeTarget, setRegularizeTarget] = useState<RegularizeTarget | null>(null);
  const todayQuery = useMyAttendanceToday();
  const workedTime = useWorkedTime(todayQuery.data);
  const clockIn = useClockIn();
  const clockOut = useClockOut();

  const toggleClock = () => (workedTime.isClockedIn ? clockOut.mutate() : clockIn.mutate());
  const errorMessage = [clockIn.error, clockOut.error, todayQuery.error].find((e) => e instanceof Error)?.message;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-5 sm:px-6 lg:px-8">
      {(clockIn.isError || clockOut.isError || todayQuery.isError) && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {errorMessage ?? "Could not update attendance."}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <AttendanceStatsCard today={today} />
        <TimingsCard today={today} attendance={todayQuery.data} totalSeconds={workedTime.totalSeconds} />
        <ActionsCard
          attendance={todayQuery.data}
          isClockedIn={workedTime.isClockedIn}
          loading={todayQuery.isLoading}
          saving={clockIn.isPending || clockOut.isPending}
          onToggle={toggleClock}
        />
      </div>

      <AttendanceLogSection today={today} onRegularize={setRegularizeTarget} />
      <RegularizeDialog target={regularizeTarget} onClose={() => setRegularizeTarget(null)} />
    </div>
  );
}
