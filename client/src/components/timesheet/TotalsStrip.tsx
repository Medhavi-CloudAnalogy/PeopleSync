import type { Timesheet } from "@/hooks/timesheets/useTimesheet";
import { formatMinutes } from "@/lib/timesheet";

function Metric({ label, minutes, tone }: { label: string; minutes: number; tone: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={`size-2.5 rounded-full ${tone}`} />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{formatMinutes(minutes)}</span>
    </div>
  );
}

export function TotalsStrip({ totals }: { totals: Timesheet["totals"] }) {
  const percent = totals.expectedMinutes ? Math.min(100, (totals.loggedMinutes / totals.expectedMinutes) * 100) : 0;
  return (
    <div className="grid gap-4 border-b border-border px-4 py-4 sm:grid-cols-[minmax(180px,1fr)_repeat(3,minmax(90px,auto))] sm:items-center">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>Total</span>
          <span>{formatMinutes(totals.loggedMinutes)} / {formatMinutes(totals.expectedMinutes)}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <Metric label="Billable" minutes={totals.billableMinutes} tone="bg-chart-1" />
      <Metric label="Non-billable" minutes={totals.nonBillableMinutes} tone="bg-chart-3" />
      <Metric label="Time off" minutes={totals.timeOffMinutes} tone="bg-chart-2" />
    </div>
  );
}
