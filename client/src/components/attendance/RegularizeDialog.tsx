"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Info, MinusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import SideDrawer from "@/components/common/SideDrawer";
import { useMyRegularizationBalance, useRequestRegularization } from "@/hooks/attendance/useRegularization";

export type RegularizeTarget = { date: string; shift?: { startTime: string; endTime: string } | null };

type LogRow = { key: number; clockIn: string; clockOut: string };

const MAX_LOGS = 10;

function clockLabel(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function dateLabel(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const timeInputClass =
  "w-full rounded-md border border-border bg-muted px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary";

export default function RegularizeDialog({ target, onClose }: { target: RegularizeTarget | null; onClose: () => void }) {
  const request = useRequestRegularization();
  const balance = useMyRegularizationBalance(!!target);
  const noBalance = balance.data ? balance.data.remaining <= 0 : false;

  const footer = (
    <>
      <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="regularize-form" disabled={request.isPending || noBalance}>
        {request.isPending ? "Requesting..." : "Request"}
      </Button>
    </>
  );

  return (
    <SideDrawer open={!!target} title="Request Attendance Regularization" onClose={onClose} footer={footer}>
      {target && (
        <Form
          key={target.date}
          target={target}
          request={request}
          remaining={balance.data?.remaining}
          limit={balance.data?.limit}
          onClose={onClose}
        />
      )}
    </SideDrawer>
  );
}

function Form({
  target,
  request,
  remaining,
  limit,
  onClose,
}: {
  target: RegularizeTarget;
  request: ReturnType<typeof useRequestRegularization>;
  remaining?: number;
  limit?: number;
  onClose: () => void;
}) {
  const { date, shift } = target;
  const [logs, setLogs] = useState<LogRow[]>([
    { key: 0, clockIn: shift?.startTime ?? "09:00", clockOut: shift?.endTime ?? "18:00" },
  ]);
  const [nextKey, setNextKey] = useState(1);
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function update(key: number, patch: Partial<LogRow>) {
    setLogs((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addLog() {
    const last = logs[logs.length - 1];
    setLogs((rows) => [...rows, { key: nextKey, clockIn: last?.clockOut ?? "", clockOut: "" }]);
    setNextKey((k) => k + 1);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sorted = [...logs].sort((a, b) => a.clockIn.localeCompare(b.clockIn));
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].clockOut <= sorted[i].clockIn) return setLocalError("Clock-out must be after clock-in in every log");
      if (i > 0 && sorted[i].clockIn < sorted[i - 1].clockOut) return setLocalError("Logs must not overlap each other");
    }
    setLocalError(null);
    request.mutate(
      {
        date,
        entries: sorted.map((l) => ({
          clockIn: `${date}T${l.clockIn}:00+05:30`,
          clockOut: `${date}T${l.clockOut}:00+05:30`,
        })),
        reason: reason.trim(),
      },
      { onSuccess: onClose }
    );
  }

  const error = localError ?? (request.isError ? (request.error as Error).message : null);

  return (
    <form id="regularize-form" onSubmit={handleSubmit} className="space-y-6">
      <div className="flex justify-between gap-4 border-b border-border pb-4 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Selected date</p>
          <p className="mt-1 font-medium">{dateLabel(date)}</p>
        </div>
        {shift && (
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Shift timings</p>
            <p className="mt-1 font-medium">{clockLabel(shift.startTime)} - {clockLabel(shift.endTime)}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Info className="size-4 text-muted-foreground" />
        <span className="text-muted-foreground">Remaining balance:</span>
        <span className="font-semibold">
          {remaining === undefined ? "…" : `${remaining} request${remaining === 1 ? "" : "s"}`}
          {limit !== undefined && <span className="font-normal text-muted-foreground"> of {limit} this month</span>}
        </span>
      </div>
      {remaining === 0 && (
        <p className="text-sm text-destructive">You have used all your regularization requests for this month.</p>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold">Attendance Adjustment</p>
          <Button type="button" variant="outline" size="sm" onClick={addLog} disabled={logs.length >= MAX_LOGS}>
            + Add Log
          </Button>
        </div>
        <ul className="space-y-3">
          {logs.map((log) => (
            <li key={log.key} className="flex items-center gap-2">
              <ArrowDownLeft className="size-4 shrink-0 text-success" />
              <input aria-label="Clock in" type="time" required value={log.clockIn} onChange={(e) => update(log.key, { clockIn: e.target.value })} className={timeInputClass} />
              <ArrowUpRight className="size-4 shrink-0 text-destructive" />
              <input aria-label="Clock out" type="time" required value={log.clockOut} onChange={(e) => update(log.key, { clockOut: e.target.value })} className={timeInputClass} />
              <button
                type="button"
                aria-label="Remove log"
                disabled={logs.length === 1}
                onClick={() => setLogs((rows) => rows.filter((r) => r.key !== log.key))}
                className="shrink-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
              >
                <MinusCircle className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <label htmlFor="reg-note" className="mb-2 block text-sm font-semibold">Note</label>
        <textarea
          id="reg-note"
          required
          minLength={5}
          maxLength={500}
          rows={4}
          placeholder="Enter note"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
