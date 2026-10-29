import { PartyPopper } from "lucide-react";
import type { LeaveRequest } from "@/hooks/leave/useLeave";
import { NativeSelect } from "@/components/ui/native-select";
import { formatDateDisplay } from "@/lib/leave";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR + 1];

export function LeavePendingSection({
  pending,
  year,
  onYearChange,
  onCancel,
  onRequestLeave,
  onCompOff,
  onPolicy,
}: {
  pending: LeaveRequest[];
  year: number;
  onYearChange: (year: number) => void;
  onCancel: (id: string) => void;
  onRequestLeave: () => void;
  onCompOff: () => void;
  onPolicy: () => void;
}) {
  const linkClass = "text-left text-xs text-primary transition-colors hover:underline";
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Pending leave requests{pending.length > 0 ? ` (${pending.length})` : ""}
        </h2>
        <NativeSelect
            aria-label="Select Leave Year"
            value={year}
            onChange={(e) => onYearChange(Number(e.target.value))}
            size="sm"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                Jan {y} - Dec {y}
              </option>
            ))}
          </NativeSelect>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-5 shadow-lg sm:p-6 lg:col-span-3">
          {pending.length === 0 ? (
            <>
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary">
                <PartyPopper className="size-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Hurray! No pending leave requests</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Request leave on the right!</p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-wrap gap-3">
              {pending.map((req) => (
                <div key={req.id} className="flex items-center justify-between gap-4 rounded-md border border-border bg-card px-4 py-2 text-xs">
                  <div>
                    <span className="font-semibold text-foreground">{req.leaveType.name}</span>
                    <span className="ml-2 text-muted-foreground">
                      {formatDateDisplay(req.fromDate)} – {formatDateDisplay(req.toDate)} ({req.days}d)
                    </span>
                  </div>
                  <button type="button" onClick={() => onCancel(req.id)} className="text-destructive hover:text-destructive/80 hover:underline">
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center gap-2 rounded-lg border border-border bg-card p-4 shadow-lg sm:p-5 lg:col-span-1">
          <button
            type="button"
            onClick={onRequestLeave}
            className="w-full rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            Request Leave
          </button>
          <div className="flex flex-col gap-1 pt-1">
            <button type="button" onClick={onCompOff} className={linkClass}>Request Credit for Compensatory Off</button>
            <button type="button" onClick={onPolicy} className={linkClass}>Leave Policy Explanation</button>
          </div>
        </div>
      </div>
    </>
  );
}
