import { useQuery } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import type { Attendance, AttendanceSession, AttendanceStatus } from "@/hooks/attendance/useAttendance";

export type LogDay = {
  date: string;
  kind: "WORKDAY" | "WEEKLY_OFF" | "LEAVE" | "NO_RECORD";
  regularizationStatus: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | null;
  leave: { leaveType: string; halfDay: "FIRST_HALF" | "SECOND_HALF" | null } | null;
  attendance: (Pick<
    Attendance,
    | "id"
    | "date"
    | "status"
    | "workMinutes"
    | "grossMinutes"
    | "effectiveMinutes"
    | "breakMinutes"
    | "arrival"
    | "shift"
    | "openSince"
    | "employee"
  > & { sessions: AttendanceSession[] }) | null;
};

export type AttendanceStatBlock = {
  avgMinutesPerDay: number;
  onTimePercent: number;
};

export type AttendanceStats = {
  me: AttendanceStatBlock;
  team: AttendanceStatBlock;
};

export function useMyAttendanceLog(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ["attendance", "log", from, to],
    enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ myAttendanceLog: LogDay[] }>(
        `query ($from: String!, $to: String!) {
          myAttendanceLog(from: $from, to: $to) {
            date kind regularizationStatus
            leave { leaveType halfDay }
            attendance {
              id date status workMinutes grossMinutes effectiveMinutes breakMinutes
              arrival { onTime lateSeconds }
              shift { startTime endTime breakMinutes }
              openSince sessions { id clockIn clockOut source }
              employee { id employeeCode firstName lastName }
            }
          }
        }`,
        { from, to },
      );
      return data.myAttendanceLog;
    },
  });
}

export function useAttendanceStats(
  period: "LAST_WEEK" | "LAST_MONTH" | "LAST_30_DAYS" | "THIS_MONTH" | "CUSTOM_RANGE",
  range?: { from: string; to: string },
) {
  return useQuery({
    queryKey: ["attendance", "stats", period, range],
    queryFn: async () => {
      const data = await gqlRequest<{ attendanceStats: AttendanceStats }>(
        `query ($period: StatsPeriod!, $from: String, $to: String) {
          attendanceStats(period: $period, from: $from, to: $to) {
            me { avgMinutesPerDay onTimePercent }
            team { avgMinutesPerDay onTimePercent }
          }
        }`,
        { period, from: range?.from, to: range?.to },
      );
      return data.attendanceStats;
    },
    enabled: period !== "CUSTOM_RANGE" || !!range?.from && !!range?.to,
  });
}

export type AttendanceLogStatus = AttendanceStatus;
