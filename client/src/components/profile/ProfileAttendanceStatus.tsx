"use client";

import { Badge } from "@/components/ui/badge";
import { useEmployeeClockStatus } from "@/hooks/attendance/useAttendance";

export function ProfileAttendanceStatus({ employeeId }: { employeeId: string }) {
    const { data: status, isError, isLoading, error } = useEmployeeClockStatus(employeeId);

    if (isLoading) return <Badge variant="secondary">Checking attendance...</Badge>;
    if (isError) {
        return (
            <span role="alert" className="text-xs text-destructive">
                {error instanceof Error ? error.message : "Attendance status unavailable."}
            </span>
        );
    }

    if (status === "CLOCKED_IN") return <Badge>Clocked in</Badge>;
    if (status === "REMOTE_CLOCKED_IN") return <Badge>Remote clocked in</Badge>;
    if (status === "CLOCKED_OUT") return <Badge variant="secondary">Clocked out</Badge>;
    return <Badge variant="outline">Not in yet</Badge>;
}
