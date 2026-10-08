import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import { formatHMS } from "@/lib/attendance";

export type AttendanceStatus = "PRESENT" | "HALF_DAY" | "ABSENT" | "ON_LEAVE" | "HOLIDAY" | "WEEKEND";
export type SessionSource = "WEB" | "REMOTE_LOGIN" | "MANUAL" | "REGULARIZATION";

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
  id date status workMinutes openSince
  sessions { id clockIn clockOut source }
  employee { id employeeCode firstName lastName }
`;

const TODAY_KEY = ["attendance", "today"] as const;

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

function useClockMutation(field: "clockIn" | "clockOut") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const data = await gqlRequest<Record<string, Attendance>>(`mutation { ${field} { ${FIELDS} } }`);
      return data[field];
    },
    onSuccess: (attendance) => {
      qc.setQueryData(TODAY_KEY, attendance); // widget updates instantly
      qc.invalidateQueries({ queryKey: ["attendance", "log"] });
      qc.invalidateQueries({ queryKey: ["dashboardStats"] });
    },
  });
}

/** mutate() with no arguments. error.message holds the server's text, e.g. "You are already clocked in". */
export const useClockIn = () => useClockMutation("clockIn");
export const useClockOut = () => useClockMutation("clockOut");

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