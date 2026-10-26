"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FolderKanban,
  Search,
  Send,
  TimerReset,
} from "lucide-react";
import {
  useMyPastDueTimesheets,
  useMyProjectTime,
  useMyRejectedTimesheets,
  useMyTimeSummary,
  useMyTimesheet,
  useMyTimesheetActivity,
  useSaveTimesheetEntries,
  useSubmitTimesheet,
} from "@/hooks/timesheets/useTimesheet";
import type { TimesheetEntry } from "@/hooks/timesheets/useTimesheet";
import { useAllocatedProjects } from "@/hooks/projects/useProjects";
import {
  addDays,
  formatMinutes,
  mondayOf,
  parseDuration,
  weekDates,
} from "@/lib/timesheet";

const routeForTab = (id: string) => `/me/timesheet/${id}?fromTimesheet=false`;
const displayDate = (value: string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en", options ?? { day: "2-digit", month: "short" }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
const personName = (person: { firstName: string; lastName?: string }) =>
  [person.firstName, person.lastName].filter(Boolean).join(" ");
const panelClass = "rounded-xl border border-border bg-card";
const buttonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50";
const primaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50";

function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center px-5 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Clock3 className="size-5" />
      </div>
      <p className="font-medium">{title}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function LoadingState() {
  return <p className="p-6 text-sm text-muted-foreground">Loading timesheet data...</p>;
}

function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {message}
    </div>
  );
}

export function AllTimesheetsPage({ initialWeek }: { initialWeek?: string }) {
  const [weekStart, setWeekStart] = useState(() => {
    const requestedWeek = initialWeek;
    return requestedWeek && /^\d{4}-\d{2}-\d{2}$/.test(requestedWeek) &&
      mondayOf(requestedWeek) === requestedWeek
      ? requestedWeek
      : mondayOf();
  });
  const [cellEdits, setCellEdits] = useState<Record<string, string>>({});
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [projectId, setProjectId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState("");
  const [dailySubmission, setDailySubmission] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const dates = useMemo(() => weekDates(weekStart), [weekStart]);
  const timesheetQuery = useMyTimesheet(weekStart);
  const previousWeekQuery = useMyTimesheet(addDays(weekStart, -7));
  const activityQuery = useMyTimesheetActivity(weekStart);
  const projectsQuery = useAllocatedProjects(search || undefined);
  const saveMutation = useSaveTimesheetEntries();
  const submitMutation = useSubmitTimesheet();
  const timesheet = timesheetQuery.data;
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const project = projects.find((item) => item.id === projectId);
  const chosenTask = project?.tasks.find((item) => item.id === taskId);
  const tasks = useMemo(() => {
    const rows = timesheet?.rows ?? [];
    const taskById = new Map(rows.map((row) => [row.task.id, row.task]));
    for (const allocated of projects) {
      for (const task of allocated.tasks) {
        if (selectedTaskIds.includes(task.id)) {
          taskById.set(task.id, {
            id: task.id,
            code: task.code,
            name: task.name,
            kind: task.kind,
            project: {
              id: allocated.id,
              code: allocated.code,
              name: allocated.name,
              clientName: allocated.clientName,
            },
          });
        }
      }
    }
    return [...taskById.values()].sort((a, b) =>
      `${a.project.name} ${a.name}`.localeCompare(`${b.project.name} ${b.name}`),
    );
  }, [projects, selectedTaskIds, timesheet?.rows]);
  const entryByCell = useMemo(() => {
      const entries = new Map<string, TimesheetEntry>();
    for (const row of timesheet?.rows ?? []) {
      for (const entry of row.entries) entries.set(`${row.task.id}|${entry.date}`, entry);
    }
    return entries;
  }, [timesheet?.rows]);
  const dayTotals = dates.map((date) =>
    tasks.reduce((total, task) => {
      const entry = entryByCell.get(`${task.id}|${date}`);
      const key = `${task.id}|${date}`;
      const value = cellEdits[key] ?? (entry ? formatMinutes(entry.minutes) : "");
      const minutes = parseDuration(value);
      return total + (minutes ?? 0);
    }, 0),
  );
  const loggedMinutes = timesheet?.totals.loggedMinutes ?? 0;
  const expectedMinutes = timesheet?.totals.expectedMinutes ?? 0;
  const percent = expectedMinutes ? Math.min(100, (loggedMinutes / expectedMinutes) * 100) : 0;

  if (timesheetQuery.isLoading || projectsQuery.isLoading) return <LoadingState />;
  if (timesheetQuery.error) return <ErrorState message={timesheetQuery.error.message} />;
  if (!timesheet) return <ErrorState message="Could not load the timesheet." />;

  const changeWeek = (offset: number) => {
    setWeekStart((current) => addDays(current, offset * 7));
    setCellEdits({});
    setSelectedDates([]);
    setMessage("");
  };
  const selectWeek = (date: string) => {
    setWeekStart(mondayOf(date));
    setCellEdits({});
    setSelectedDates([]);
    setMessage("");
  };
  const updateCell = (key: string, value: string) =>
    setCellEdits((current) => ({ ...current, [key]: value }));
  const save = async () => {
    setMessage("");
    const entries: { taskId: string; date: string; minutes: number }[] = [];
    for (const task of tasks) {
      for (const date of dates) {
        const key = `${task.id}|${date}`;
        if (!(key in cellEdits)) continue;
        const minutes = parseDuration(cellEdits[key]);
        if (minutes === null) {
          setMessage(`Enter a valid duration for ${task.name} on ${displayDate(date)}.`);
          return;
        }
        const oldEntry = entryByCell.get(key);
        if (minutes !== (oldEntry?.minutes ?? 0)) entries.push({ taskId: task.id, date, minutes });
      }
    }
    if (!entries.length) {
      setMessage("There are no changes to save.");
      return;
    }
    try {
      await saveMutation.mutateAsync({ weekStart, entries });
      setCellEdits({});
      setMessage("Timesheet saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the timesheet.");
    }
  };
  const submit = async () => {
    setMessage("");
    try {
      await submitMutation.mutateAsync({
        weekStart,
        dates: dailySubmission ? selectedDates : undefined,
      });
      setSelectedDates([]);
      setMessage(dailySubmission ? "Selected days submitted." : "Timesheet submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit the timesheet.");
    }
  };
  const addTask = () => {
    if (!chosenTask) return;
    setSelectedTaskIds((current) =>
      current.includes(chosenTask.id) ? current : [...current, chosenTask.id],
    );
    setTaskId("");
    setShowPicker(false);
  };
  const copyLastWeek = () => {
    const previous = previousWeekQuery.data;
    if (!previous) return;
    setSelectedTaskIds((current) => [
      ...new Set([...current, ...previous.rows.map((row) => row.task.id)]),
    ]);
    const copied: Record<string, string> = {};
    for (const row of previous.rows) {
      for (const entry of row.entries) {
        if (entry.minutes > 0) {
          copied[`${row.task.id}|${addDays(entry.date, 7)}`] = formatMinutes(entry.minutes);
        }
      }
    }
    setCellEdits(copied);
    setMessage("Last week's hours copied. Save to keep these entries.");
  };
  const toggleDate = (date: string) =>
    setSelectedDates((current) =>
      current.includes(date) ? current.filter((item) => item !== date) : [...current, date],
    );
  const comments = (timesheet.rows ?? []).flatMap((row) =>
    row.entries
      .filter((entry) => entry.comment)
      .map((entry) => ({ task: row.task, entry })),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Timesheets"
        description="Plan, save and submit your time for the selected week."
      />
      <section className={`${panelClass} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous week" className={buttonClass} onClick={() => changeWeek(-1)}>
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-36 text-center text-sm font-medium">
              {displayDate(weekStart, { day: "2-digit", month: "short" })} - {displayDate(addDays(weekStart, 6), { day: "2-digit", month: "short", year: "numeric" })}
            </span>
            <button type="button" aria-label="Next week" className={buttonClass} onClick={() => changeWeek(1)}>
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Choose week"
              className={buttonClass}
              onClick={() => {
                const picker = document.getElementById("timesheet-week-picker") as HTMLInputElement | null;
                picker?.showPicker?.();
                picker?.focus();
              }}
            >
              <CalendarDays className="size-4" />
            </button>
            <input
              id="timesheet-week-picker"
              type="date"
              aria-label="Choose a date in the week"
              className="sr-only"
              value={weekStart}
              onChange={(event) => selectWeek(event.target.value)}
            />
          </div>
          <button
            type="button"
            className={buttonClass}
            onClick={copyLastWeek}
            disabled={previousWeekQuery.isLoading || !previousWeekQuery.data?.rows.length}
          >
            <TimerReset className="size-4" />
            Copy last week hours
          </button>
        </div>

        <div className="grid gap-4 border-b border-border px-4 py-4 sm:grid-cols-[minmax(180px,1fr)_repeat(3,minmax(90px,auto))] sm:items-center">
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Total</span>
              <span>{formatMinutes(loggedMinutes)} / {formatMinutes(expectedMinutes)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
            </div>
          </div>
          <Metric label="Billable" minutes={timesheet.totals.billableMinutes} tone="bg-chart-1" />
          <Metric label="Non-billable" minutes={timesheet.totals.nonBillableMinutes} tone="bg-chart-3" />
          <Metric label="Time off" minutes={timesheet.totals.timeOffMinutes} tone="bg-chart-2" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <button type="button" className={buttonClass} onClick={() => setShowPicker((shown) => !shown)}>
            + Add Time Entry
          </button>
          <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={dailySubmission}
              onChange={(event) => {
                setDailySubmission(event.target.checked);
                setSelectedDates([]);
              }}
              className="size-4 accent-primary"
            />
            Submit daily time entry
          </label>
        </div>

        {showPicker && (
          <div className="grid gap-3 border-b border-border bg-muted/40 p-4 sm:grid-cols-[1fr_1fr_auto]">
            <label className="space-y-1 text-xs font-medium sm:col-span-3">
              Search allocated projects
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Project name, code or client"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              Project
              <select
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setTaskId("");
                }}
                className="w-full"
              >
                <option value="">Choose a project</option>
                {projects.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium">
              Task
              <select value={taskId} onChange={(event) => setTaskId(event.target.value)} className="w-full" disabled={!project}>
                <option value="">Choose a task</option>
                {project?.tasks.map((task) => <option key={task.id} value={task.id}>{task.name} ({task.kind.replace("_", " ")})</option>)}
              </select>
            </label>
            <button type="button" className={`${primaryButtonClass} self-end`} disabled={!chosenTask} onClick={addTask}>
              Add task
            </button>
          </div>
        )}

        {projectsQuery.error && <div className="px-4 pt-3"><ErrorState message={projectsQuery.error.message} /></div>}
        {timesheet.rows.length === 0 && tasks.length === 0 ? (
          <EmptyState title="No time entries yet" detail="Use Add Time Entry to choose an allocated project and task, then enter your hours for each day." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead className="bg-muted/60 text-xs text-muted-foreground">
                <tr>
                  <th className="sticky left-0 z-[1] min-w-56 bg-muted/90 px-4 py-3 font-medium">Projects / tasks</th>
                  {dates.map((date, index) => (
                    <th key={date} className="min-w-24 px-2 py-3 text-center font-medium">
                      {dailySubmission && (
                        <input
                          type="checkbox"
                          aria-label={`Select ${displayDate(date)} for daily submission`}
                          checked={selectedDates.includes(date)}
                          onChange={() => toggleDate(date)}
                          className="mb-1 size-3.5 accent-primary"
                        />
                      )}
                      <span className="block">{displayDate(date, { day: "2-digit", month: "short" })}</span>
                      <span className="mt-0.5 block">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</span>
                    </th>
                  ))}
                  <th className="min-w-24 px-3 py-3 text-center font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const rowTotal = dates.reduce((total, date) => {
                    const entry = entryByCell.get(`${task.id}|${date}`);
                    const value = cellEdits[`${task.id}|${date}`] ?? (entry ? formatMinutes(entry.minutes) : "");
                    return total + (parseDuration(value) ?? 0);
                  }, 0);
                  return (
                    <tr key={task.id} className="border-t border-border">
                      <th className="sticky left-0 z-[1] bg-card px-4 py-3 text-left font-medium">
                        <span className="block text-xs text-muted-foreground">{task.project.name}</span>
                        <span>{task.name}</span>
                        <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground">{task.kind.replace("_", " ")}</span>
                      </th>
                      {dates.map((date) => {
                        const key = `${task.id}|${date}`;
                        const entry = entryByCell.get(key);
                        const locked = entry?.status === "APPROVED" || entry?.status === "SUBMITTED";
                        const value = cellEdits[key] ?? (entry ? formatMinutes(entry.minutes) : "");
                        return (
                          <td key={date} className="border-l border-border/70 px-2 py-2 text-center">
                            <input
                              aria-label={`${task.name} on ${displayDate(date)}`}
                              value={value}
                              placeholder="0:00"
                              disabled={locked}
                              onChange={(event) => updateCell(key, event.target.value)}
                              className="h-9 w-20 rounded-md border border-input bg-background px-2 text-center text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:bg-muted disabled:text-muted-foreground"
                            />
                            {entry?.status === "REJECTED" && (
                              <span className="mt-1 block text-[10px] text-destructive" title={entry.reviewNote ?? "Rejected"}>Rejected</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="border-l border-border/70 px-3 py-2 text-center font-medium">{formatMinutes(rowTotal)}</td>
                    </tr>
                  );
                })}
                {timesheet.rows.some((row) => row.task.name.toLowerCase().includes("leave")) && (
                  <tr className="border-t border-border bg-muted/30 text-xs text-muted-foreground">
                    <th className="sticky left-0 bg-muted/50 px-4 py-2 text-left font-medium">Approved time off</th>
                    {timesheet.days.map((day) => <td key={day.date} className="px-2 py-2 text-center">{formatMinutes(day.timeOffMinutes)}</td>)}
                    <td className="px-2 py-2 text-center">{formatMinutes(timesheet.totals.timeOffMinutes)}</td>
                  </tr>
                )}
                <tr className="border-t-2 border-border bg-muted/30 font-semibold">
                  <th className="sticky left-0 bg-muted/50 px-4 py-3 text-right">Total hours/day</th>
                  {dayTotals.map((total, index) => (
                    <td key={dates[index]} className="px-2 py-3 text-center">{formatMinutes(total + (timesheet.days[index]?.timeOffMinutes ?? 0))}</td>
                  ))}
                  <td className="px-2 py-3 text-center">{formatMinutes(dayTotals.reduce((sum, value) => sum + value, 0) + timesheet.totals.timeOffMinutes)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-3">
          <span aria-live="polite" className="text-sm text-muted-foreground">
            {message || (timesheet.status === "SUBMITTED" ? "Submitted for review" : `Status: ${timesheet.status.replace("_", " ").toLowerCase()}`)}
          </span>
          <div className="flex gap-2">
            <button type="button" className={buttonClass} onClick={save} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              className={primaryButtonClass}
              onClick={submit}
              disabled={submitMutation.isPending || (dailySubmission && selectedDates.length === 0)}
            >
              <Send className="size-4" />
              {submitMutation.isPending ? "Submitting..." : dailySubmission ? "Submit selected days" : "Submit weekly timesheet"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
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
          ) : <EmptyState title="No comments yet" detail="Comments attached to time entries will appear here." />}
        </section>
        <section className={panelClass}>
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-semibold">Timesheet Activity <span className="text-sm font-normal text-muted-foreground">({displayDate(weekStart)} - {displayDate(addDays(weekStart, 6))})</span></h2>
          </div>
          {activityQuery.isLoading ? <LoadingState /> : activityQuery.error ? (
            <div className="p-4"><ErrorState message={activityQuery.error.message} /></div>
          ) : activityQuery.data?.length ? (
            <ul className="divide-y divide-border">
              {activityQuery.data.map((item, index) => (
                <li key={`${item.createdAt}-${index}`} className="px-4 py-3 text-sm">
                  <p><span className="font-medium">{personName(item.actor)}</span> {item.action.toLowerCase()} {item.taskCount} task(s) across {item.days} day(s).</p>
                  {item.note && <p className="mt-1 text-muted-foreground">{item.note}</p>}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No activity found" detail="Timesheet submission and review activity will be shown here." />}
        </section>
      </div>
    </div>
  );
}

function Metric({ label, minutes, tone }: { label: string; minutes: number; tone: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={`size-2.5 rounded-full ${tone}`} />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{formatMinutes(minutes)}</span>
    </div>
  );
}

export function PastDuePage() {
  const query = useMyPastDueTimesheets();
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <>
      <PageHeader title="Past Due" description="Weeks that still need timesheet entries or submission." />
      <section className={panelClass}>
        {query.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-muted/60 text-xs text-muted-foreground">
                <tr><th className="px-4 py-3">Week</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Logged</th><th className="px-4 py-3">Expected</th><th className="px-4 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {query.data.map((week) => (
                  <tr key={week.weekStart}>
                    <td className="px-4 py-3">{displayDate(week.weekStart)} - {displayDate(week.weekEnd, { day: "2-digit", month: "short", year: "numeric" })}</td>
                    <td className="px-4 py-3">{week.reason === "MISSING" ? "Missing timesheet" : "Not submitted"}</td>
                    <td className="px-4 py-3">{formatMinutes(week.loggedMinutes)}</td>
                    <td className="px-4 py-3">{formatMinutes(week.expectedMinutes)}</td>
                    <td className="px-4 py-3"><Link className="text-primary hover:underline" href={`${routeForTab("all-timesheets")}&week=${week.weekStart}`}>Open week</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="You're all caught up" detail="There are no past-due timesheets for your allocated projects." />}
      </section>
    </>
  );
}

export function RejectedTimesheetsPage() {
  const query = useMyRejectedTimesheets();
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <>
      <PageHeader title="Rejected Timesheets" description="Entries returned for updates by your reviewer." />
      <section className={panelClass}>
        {query.data?.items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-muted/60 text-xs text-muted-foreground">
                <tr><th className="px-4 py-3">Week</th><th className="px-4 py-3">Project / task</th><th className="px-4 py-3">Rejected entries</th><th className="px-4 py-3">Total</th><th className="px-4 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {query.data.items.map((item) => (
                  <tr key={`${item.weekStart}-${item.task.id}`}>
                    <td className="px-4 py-3">{displayDate(item.weekStart)}</td>
                    <td className="px-4 py-3">{item.task.project.name} · {item.task.name}</td>
                    <td className="px-4 py-3">{item.entries.length}</td>
                    <td className="px-4 py-3">{formatMinutes(item.totalMinutes)}</td>
                    <td className="px-4 py-3"><Link className="text-primary hover:underline" href={`${routeForTab("all-timesheets")}&week=${item.weekStart}`}>Review week</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No rejected entries" detail="Any entries returned by a reviewer will appear here." />}
      </section>
    </>
  );
}

function DateRangeControls({
  from, to, setFrom, setTo,
}: {
  from: string; to: string; setFrom: (value: string) => void; setTo: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="space-y-1 text-xs font-medium">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="block" /></label>
      <label className="space-y-1 text-xs font-medium">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="block" /></label>
    </div>
  );
}

function useReportRange() {
  const [from, setFrom] = useState(() => addDays(mondayOf(), -28));
  const [to, setTo] = useState(() => addDays(mondayOf(), 6));
  return { from, to, setFrom, setTo };
}

export function ProjectTimePage() {
  const range = useReportRange();
  const query = useMyProjectTime(range.from, range.to);
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <div className="space-y-4">
      <PageHeader title="Project Time" description="Logged time by project and task for a selected date range." />
      <DateRangeControls {...range} />
      <section className={panelClass}>
        {query.data?.length ? (
          <div className="divide-y divide-border">
            {query.data.map((project) => (
              <div key={project.project.id} className="p-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <div><h2 className="font-semibold">{project.project.name}</h2><p className="text-xs text-muted-foreground">{project.project.code}{project.project.clientName ? ` · ${project.project.clientName}` : ""}</p></div>
                  <div className="text-right text-sm"><p>{formatMinutes(project.totalMinutes)} logged</p><p className="text-xs text-muted-foreground">{formatMinutes(project.approvedMinutes)} approved</p></div>
                </div>
                <ul className="mt-3 space-y-2 border-l border-border pl-4">
                  {project.tasks.map((task) => <li key={task.task.id} className="flex justify-between gap-3 text-sm"><span>{task.task.name}</span><span className="text-muted-foreground">{formatMinutes(task.minutes)}</span></li>)}
                </ul>
              </div>
            ))}
          </div>
        ) : <EmptyState title="No project time in this range" detail="Your logged time will be grouped by project and task here." />}
      </section>
    </div>
  );
}

export function TimeSummaryPage() {
  const range = useReportRange();
  const query = useMyTimeSummary(range.from, range.to);
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  const summary = query.data;
  return (
    <div className="space-y-4">
      <PageHeader title="Time Summary" description="Weekly overview of expected, logged, billable and non-billable hours." />
      <DateRangeControls {...range} />
      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <SummaryCard label="Logged" value={summary.totals.loggedMinutes} />
          <SummaryCard label="Expected" value={summary.totals.expectedMinutes} />
          <SummaryCard label="Billable" value={summary.totals.billableMinutes} />
          <SummaryCard label="Non-billable" value={summary.totals.nonBillableMinutes} />
          <SummaryCard label="Time off" value={summary.totals.timeOffMinutes} />
        </div>
      )}
      <section className={panelClass}>
        {summary?.weeks.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-muted/60 text-xs text-muted-foreground"><tr><th className="px-4 py-3">Week starting</th><th className="px-4 py-3">Logged</th><th className="px-4 py-3">Expected</th><th className="px-4 py-3">Billable</th><th className="px-4 py-3">Non-billable</th><th className="px-4 py-3">Time off</th></tr></thead>
              <tbody className="divide-y divide-border">{summary.weeks.map((week) => <tr key={week.weekStart}><td className="px-4 py-3">{displayDate(week.weekStart, { day: "2-digit", month: "short", year: "numeric" })}</td><td className="px-4 py-3">{formatMinutes(week.loggedMinutes)}</td><td className="px-4 py-3">{formatMinutes(week.expectedMinutes)}</td><td className="px-4 py-3">{formatMinutes(week.billableMinutes)}</td><td className="px-4 py-3">{formatMinutes(week.nonBillableMinutes)}</td><td className="px-4 py-3">{formatMinutes(week.timeOffMinutes)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <EmptyState title="No timesheet summary" detail="There is no time recorded in this date range." />}
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return <div className={`${panelClass} p-4`}><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-xl font-semibold">{formatMinutes(value)}</p></div>;
}

export function MyTasksPage() {
  const query = useAllocatedProjects();
  const tasks = (query.data ?? []).flatMap((project) =>
    project.tasks.map((task) => ({ project, task })),
  );
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <>
      <PageHeader title="My Tasks" description="Active tasks available for your allocated projects." />
      <section className={panelClass}>
        {tasks.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-muted/60 text-xs text-muted-foreground"><tr><th className="px-4 py-3">Task</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Project role</th></tr></thead>
              <tbody className="divide-y divide-border">{tasks.map(({ project, task }) => <tr key={task.id}><td className="px-4 py-3 font-medium">{task.name}<span className="ml-2 text-xs text-muted-foreground">{task.code}</span></td><td className="px-4 py-3">{project.name}</td><td className="px-4 py-3">{task.kind.replace("_", " ")}</td><td className="px-4 py-3">{project.role.toLowerCase()}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <EmptyState title="No active tasks" detail="Tasks for your allocated projects will appear here." />}
      </section>
    </>
  );
}

export function ProjectsAllocatedPage() {
  const [search, setSearch] = useState("");
  const query = useAllocatedProjects(search || undefined);
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <div className="space-y-4">
      <PageHeader title="Projects Allocated" description="Projects and active tasks currently assigned to you." />
      <label className="relative block max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search projects, codes or clients"
          className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </label>
      <div className="grid gap-3 lg:grid-cols-2">
        {query.isLoading ? <div className={`${panelClass} p-4 text-sm text-muted-foreground`}>Loading projects...</div> :
          query.data?.length ? query.data.map((project) => (
            <section key={project.id} className={`${panelClass} p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FolderKanban className="size-5" /></span>
                  <div><h2 className="font-semibold">{project.name}</h2><p className="text-xs text-muted-foreground">{project.code}{project.clientName ? ` · ${project.clientName}` : ""}</p></div>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">{project.role.toLowerCase()}</span>
              </div>
              <div className="mt-4 border-t border-border pt-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Tasks ({project.tasks.length})</p>
                {project.tasks.length ? <ul className="flex flex-wrap gap-2">{project.tasks.map((task) => <li key={task.id} className="rounded-md bg-muted px-2.5 py-1.5 text-xs">{task.name}<span className="ml-1 text-muted-foreground">· {task.kind.replace("_", " ")}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No active tasks</p>}
              </div>
            </section>
          )) : <div className={`${panelClass} lg:col-span-2`}><EmptyState title="No projects found" detail="You don't have active project allocations matching this search." /></div>}
      </div>
    </div>
  );
}
