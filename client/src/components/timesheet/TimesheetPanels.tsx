import type { Timesheet, TimesheetActivityItem } from "@/hooks/timesheets/useTimesheet";
import { addDays, formatMinutes } from "@/lib/timesheet";
import { EmptyState, ErrorState, LoadingState } from "./TimesheetStates";
import { displayDate, panelClass, personName } from "./timesheet-utils";

export function CommentSummary({ rows }: { rows: Timesheet["rows"] }) {
  const comments = rows.flatMap((row) =>
    row.entries.filter((entry) => entry.comment).map((entry) => ({ task: row.task, entry })),
  );
  return (
    <section className={panelClass}>
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-semibold">Comment Summary</h2>
      </div>
      {comments.length ? (
        <ul className="divide-y divide-border">
          {comments.map(({ task, entry }) => (
            <li key={entry.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[1fr_auto]">
              <span className="font-medium">{task.project.name} · {task.name}</span>
              <span className="text-xs text-muted-foreground">{displayDate(entry.date)} · {formatMinutes(entry.minutes)}</span>
              <p className="text-muted-foreground sm:col-span-2">{entry.comment}</p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No comments yet" detail="Comments attached to time entries will appear here." />
      )}
    </section>
  );
}

export function ActivityPanel({
  weekStart,
  loading,
  error,
  items,
}: {
  weekStart: string;
  loading: boolean;
  error: Error | null;
  items: TimesheetActivityItem[] | undefined;
}) {
  return (
    <section className={panelClass}>
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-semibold">
          Timesheet Activity{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({displayDate(weekStart)} - {displayDate(addDays(weekStart, 6))})
          </span>
        </h2>
      </div>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <div className="p-4"><ErrorState message={error.message} /></div>
      ) : items?.length ? (
        <ul className="divide-y divide-border">
          {items.map((item, index) => (
            <li key={`${item.createdAt}-${index}`} className="px-4 py-3 text-sm">
              <p>
                <span className="font-medium">{personName(item.actor)}</span> {item.action.toLowerCase()} {item.taskCount} task(s) across {item.days} day(s).
              </p>
              {item.note && <p className="mt-1 text-muted-foreground">{item.note}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No activity found" detail="Timesheet submission and review activity will be shown here." />
      )}
    </section>
  );
}
