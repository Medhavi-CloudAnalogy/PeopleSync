import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import { formatHMS } from "@/lib/attendance";

export type AttendanceStatus = "PRESENT" | "HALF_DAY" | "ABSENT" | "ON_LEAVE" | "HOLIDAY" | "WEEKEND";
export type SessionSource = "WEB" | "REMOTE_LOGIN" | "MANUAL" | "REGULARIZATION";
export type EmployeeClockStatus = "CLOCKED_IN" | "REMOTE_CLOCKED_IN" | "CLOCKED_OUT" | "NOT_IN_YET";

export type EmployeeRef = { id: string; employeeCode: string; firstName: string; lastName: string };

export type AttendanceSession = {
  id: string;
  clockIn: string;
  clockOut: string | null;
  source: SessionSource;
};

export type Attendance = {
  id: string;
  date: string; // YYYY-MM-DD in company timezone
  status: AttendanceStatus;
  workMinutes: number; // closed sessions only
  grossMinutes: number;
  effectiveMinutes: number;
  breakMinutes: number;
  arrival: { onTime: boolean; lateSeconds: number } | null;
  shift: { startTime: string; endTime: string; breakMinutes: number } | null;
  openSince: string | null; // clock-in of the open session, if any
  sessions: AttendanceSession[];
  employee: EmployeeRef;
};

export type AttendancePage = { items: Attendance[]; total: number; page: number; pageSize: number };

type LogParams = {
  page?: number;
  pageSize?: number;
  from?: string; // YYYY-MM-DD
  to?: string;
  employeeId?: string;
  status?: AttendanceStatus;
};

const FIELDS = `
  id date status workMinutes grossMinutes effectiveMinutes breakMinutes
  arrival { onTime lateSeconds }
  shift { startTime endTime breakMinutes }
  openSince
  sessions { id clockIn clockOut source }
  employee { id employeeCode firstName lastName }
`;

const TODAY_KEY = ["attendance", "today"] as const;
const CLOCK_IN = `mutation ($remote: Boolean) { clockIn(remote: $remote) { ${FIELDS} } }`;
const CLOCK_OUT = `mutation { clockOut { ${FIELDS} } }`;

export function useMyAttendanceToday() {
  return useQuery({
    queryKey: TODAY_KEY,
    queryFn: async () => {
      const data = await gqlRequest<{ myAttendanceToday: Attendance | null }>(
        `query { myAttendanceToday { ${FIELDS} } }`
      );
      return data.myAttendanceToday;
    },
  });
}

export function useEmployeeClockStatus(employeeId: string) {
  return useQuery({
    queryKey: ["attendance", "employeeClockStatus", employeeId],
    enabled: !!employeeId,
    refetchInterval: 60_000,
    queryFn: async () => {
      const data = await gqlRequest<{ employeeClockStatus: EmployeeClockStatus }>(
        `query EmployeeClockStatus($employeeId: ID!) {
          employeeClockStatus(employeeId: $employeeId)
        }`,
        { employeeId }
      );
      return data.employeeClockStatus;
    },
  });
}

export function useAttendanceLog(params: LogParams = {}) {
  return useQuery({
    queryKey: ["attendance", "log", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ attendance: AttendancePage }>(
        `query ($page: Int, $pageSize: Int, $from: String, $to: String, $employeeId: ID, $status: AttendanceStatus) {
          attendance(page: $page, pageSize: $pageSize, from: $from, to: $to, employeeId: $employeeId, status: $status) {
            total page pageSize
            items { ${FIELDS} }
          }
        }`,
        params
      );
      return data.attendance;
    },
  });
}

function useAfterClock() {
  const qc = useQueryClient();
  return (attendance: Attendance) => {
    qc.setQueryData(TODAY_KEY, attendance);
    void qc.invalidateQueries({ queryKey: ["attendance", "log"] });
    void qc.invalidateQueries({ queryKey: ["attendance", "remoteToday"] });
    void qc.invalidateQueries({ queryKey: ["dashboardStats"] });
  };
}

/** clockIn.mutate() for office, clockIn.mutate({ remote: true }) for working remotely. */
export function useClockIn() {
  const done = useAfterClock();
  return useMutation({
    mutationFn: async (vars?: { remote?: boolean }) =>
      (await gqlRequest<{ clockIn: Attendance }>(CLOCK_IN, { remote: vars?.remote ?? false })).clockIn,
    onSuccess: done,
  });
}

export function useClockOut() {
  const done = useAfterClock();
  return useMutation({
    mutationFn: async () => (await gqlRequest<{ clockOut: Attendance }>(CLOCK_OUT)).clockOut,
    onSuccess: done,
  });
}

export function useRemoteToday() {
  return useQuery({
    queryKey: ["attendance", "remoteToday"],
    refetchInterval: 60_000,
    queryFn: async () =>
      (await gqlRequest<{ remoteToday: EmployeeRef[] }>(
        `query { remoteToday { id employeeCode firstName lastName } }`
      )).remoteToday,
  });
}

/** Ticking worked time for today: stored minutes plus the running open session.
 *  Pass the result of useMyAttendanceToday().data. Re-renders once per second only while clocked in. */
export function useWorkedTime(today: Attendance | null | undefined) {
  const openSince = today?.openSince ?? null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!openSince) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [openSince]);

  const base = (today?.workMinutes ?? 0) * 60;
  const live = openSince ? Math.max(0, Math.floor((now - new Date(openSince).getTime()) / 1000)) : 0;
  const totalSeconds = base + live;

  return { totalSeconds, formatted: formatHMS(totalSeconds), isClockedIn: !!openSince };
}