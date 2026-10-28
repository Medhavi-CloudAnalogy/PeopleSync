import type { Timesheet, TimesheetEntry } from "@/hooks/timesheets/useTimesheet";
import type { TaskRef } from "@/hooks/timesheets/useTimesheet";
import { formatMinutes, parseDuration } from "@/lib/timesheet";
import { WEEKDAY_LABELS, cellKey, displayDate } from "./timesheet-utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface CommentAnchor {
  key: string;
  top: number;
  left: number;
}

interface TimesheetGridProps {
  timesheet: Timesheet;
  tasks: TaskRef[];
  dates: string[];
  entryByCell: Map<string, TimesheetEntry>;
  cellEdits: Record<string, string>;
  cellComments: Record<string, string>;
  dailySubmission: boolean;
  selectedDates: string[];
  onToggleDate: (date: string) => void;
  onUpdateCell: (key: string, value: string) => void;
  onFocusCell: (anchor: CommentAnchor) => void;
}

export function TimesheetGrid({
  timesheet,
  tasks,
  dates,
  entryByCell,
  cellEdits,
  cellComments,
  dailySubmission,
  selectedDates,
  onToggleDate,
  onUpdateCell,
  onFocusCell,
}: TimesheetGridProps) {
  const valueFor = (key: string) => {
    const entry = entryByCell.get(key);
    return cellEdits[key] ?? (entry ? formatMinutes(entry.minutes) : "");
  };
  const minutesFor = (key: string) => parseDuration(valueFor(key)) ?? 0;

  const dayTotals = dates.map((date) => tasks.reduce((sum, task) => sum + minutesFor(cellKey(task.id, date)), 0));
  const weekTotal = dayTotals.reduce((sum, value) => sum + value, 0);
  const hasTimeOff = timesheet.rows.some((row) => row.task.name.toLowerCase().includes("leave"));

  return (
    <div className="overflow-x-auto">
      <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-[900px] border-collapse text-left text-sm">
        <TableHeader className="bg-muted/60 text-xs text-muted-foreground">
          <TableRow>
            <TableHead className="sticky left-0 z-[1] min-w-56 bg-muted/90 px-4 py-3 font-medium">Projects / tasks</TableHead>
            {dates.map((date, index) => (
              <TableHead key={date} className="min-w-24 px-2 py-3 text-center font-medium">
                {dailySubmission && (
                  <input
                    type="checkbox"
                    aria-label={`Select ${displayDate(date)} for daily submission`}
                    checked={selectedDates.includes(date)}
                    onChange={() => onToggleDate(date)}
                    className="mb-1 size-3.5 accent-primary"
                  />
                )}
                <span className="block">{displayDate(date)}</span>
                <span className="mt-0.5 block">{WEEKDAY_LABELS[index]}</span>
              </TableHead>
            ))}
            <TableHead className="min-w-24 px-3 py-3 text-center font-medium">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => {
            const rowTotal = dates.reduce((sum, date) => sum + minutesFor(cellKey(task.id, date)), 0);
            return (
              <TableRow key={task.id} className="border-t border-border">
                <TableHead className="sticky left-0 z-[1] bg-card px-4 py-3 text-left font-medium">
                  <span className="block text-xs text-muted-foreground">{task.project.name}</span>
                  <span>{task.name}</span>
                  <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground">
                    {task.kind.replace("_", " ")}
                  </span>
                </TableHead>
                {dates.map((date) => {
                  const key = cellKey(task.id, date);
                  const entry = entryByCell.get(key);
                  const locked = entry?.status === "APPROVED" || entry?.status === "SUBMITTED";
                  const value = valueFor(key);
                  const needsComment =
                    !locked && minutesFor(key) > 0 && !(cellComments[key] ?? entry?.comment ?? "").trim();
                  return (
                    <TableCell key={date} className="border-l border-border/70 px-2 py-2 text-center">
                      <input
                        aria-label={`${task.name} on ${displayDate(date)}`}
                        aria-invalid={needsComment || undefined}
                        value={value}
                        placeholder="0:00"
                        disabled={locked}
                        onFocus={(event) => {
                          const rect = event.currentTarget.getBoundingClientRect();
                          onFocusCell({
                            key,
                            top: rect.bottom + 6,
                            left: Math.max(8, Math.min(rect.left, window.innerWidth - 296)),
                          });
                        }}
                        onBlur={() => {
                          const minutes = parseDuration(value);
                          if (key in cellEdits && value.trim() && minutes !== null) {
                            onUpdateCell(key, formatMinutes(minutes));
                          }
                        }}
                        onChange={(event) => onUpdateCell(key, event.target.value)}
                        className={`h-9 w-20 rounded-md border bg-background ${needsComment ? "border-destructive" : "border-input"} px-2 text-center text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:bg-muted disabled:text-muted-foreground`}
                      />
                      {entry?.status === "REJECTED" && (
                        <span className="mt-1 block text-[10px] text-destructive" title={entry.reviewNote ?? "Rejected"}>
                          Rejected
                        </span>
                      )}
                    </TableCell>
                  );
                })}
                <TableCell className="border-l border-border/70 px-3 py-2 text-center font-medium">{formatMinutes(rowTotal)}</TableCell>
              </TableRow>
            );
          })}
          {hasTimeOff && (
            <TableRow className="border-t border-border bg-muted/30 text-xs text-muted-foreground">
              <TableHead className="sticky left-0 bg-muted/50 px-4 py-2 text-left font-medium">Approved time off</TableHead>
              {timesheet.days.map((day) => (
                <TableCell key={day.date} className="px-2 py-2 text-center">{formatMinutes(day.timeOffMinutes)}</TableCell>
              ))}
              <TableCell className="px-2 py-2 text-center">{formatMinutes(timesheet.totals.timeOffMinutes)}</TableCell>
            </TableRow>
          )}
          <TableRow className="border-t-2 border-border bg-muted/30 font-semibold">
            <TableHead className="sticky left-0 bg-muted/50 px-4 py-3 text-right">Total hours/day</TableHead>
            {dayTotals.map((total, index) => (
              <TableCell key={dates[index]} className="px-2 py-3 text-center">
                {formatMinutes(total + (timesheet.days[index]?.timeOffMinutes ?? 0))}
              </TableCell>
            ))}
            <TableCell className="px-2 py-3 text-center">{formatMinutes(weekTotal + timesheet.totals.timeOffMinutes)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
