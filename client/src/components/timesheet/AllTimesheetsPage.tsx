"use client";

import { useMemo, useState } from "react";
import { Send } from "lucide-react";
import {
  useMyTimesheet,
  useMyTimesheetActivity,
  useSaveTimesheetEntries,
  useSubmitTimesheet,
} from "@/hooks/timesheets/useTimesheet";
import type { TaskRef, TimesheetEntry } from "@/hooks/timesheets/useTimesheet";
import { useAllocatedProjects } from "@/hooks/projects/useProjects";
import { addDays, formatMinutes, mondayOf, parseDuration, weekDates } from "@/lib/timesheet";
import { CellCommentPopover } from "./CellCommentPopover";
import { TaskPicker } from "./TaskPicker";
import { TimesheetGrid, type CommentAnchor } from "./TimesheetGrid";
import { ActivityPanel, CommentSummary } from "./TimesheetPanels";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "./TimesheetStates";
import { TotalsStrip } from "./TotalsStrip";
import { WeekToolbar } from "./WeekToolbar";
import { buttonClass, cellKey, displayDate, panelClass, primaryButtonClass } from "./timesheet-utils";

type MessageKind = "success" | "error";

const initialWeekStart = (requested?: string) =>
  requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && mondayOf(requested) === requested ? requested : mondayOf();

export function AllTimesheetsPage({ initialWeek }: { initialWeek?: string }) {
  const [weekStart, setWeekStart] = useState(() => initialWeekStart(initialWeek));
  const [cellEdits, setCellEdits] = useState<Record<string, string>>({});
  const [cellComments, setCellComments] = useState<Record<string, string>>({});
  const [commentCell, setCommentCell] = useState<CommentAnchor | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [dailySubmission, setDailySubmission] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState<MessageKind>("error");

  const dates = useMemo(() => weekDates(weekStart), [weekStart]);
  const timesheetQuery = useMyTimesheet(weekStart);
  const previousWeekQuery = useMyTimesheet(addDays(weekStart, -7));
  const activityQuery = useMyTimesheetActivity(weekStart);
  const projectsQuery = useAllocatedProjects();
  const saveMutation = useSaveTimesheetEntries();
  const submitMutation = useSubmitTimesheet();
  const timesheet = timesheetQuery.data;
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  // Rows already in the timesheet plus tasks the user just added from the picker
  const tasks = useMemo<TaskRef[]>(() => {
    const taskById = new Map<string, TaskRef>((timesheet?.rows ?? []).map((row) => [row.task.id, row.task]));
    for (const allocated of projects) {
      for (const task of allocated.tasks) {
        if (!selectedTaskIds.includes(task.id)) continue;
        taskById.set(task.id, {
          id: task.id,
          code: task.code,
          name: task.name,
          kind: task.kind,
          project: { id: allocated.id, code: allocated.code, name: allocated.name, clientName: allocated.clientName },
        });
      }
    }
    return [...taskById.values()].sort((a, b) =>
      `${a.project.name} ${a.name}`.localeCompare(`${b.project.name} ${b.name}`),
    );
  }, [projects, selectedTaskIds, timesheet?.rows]);

  const entryByCell = useMemo(() => {
    const entries = new Map<string, TimesheetEntry>();
    for (const row of timesheet?.rows ?? []) {
      for (const entry of row.entries) entries.set(cellKey(row.task.id, entry.date), entry);
    }
    return entries;
  }, [timesheet?.rows]);

  if (timesheetQuery.isLoading || projectsQuery.isLoading) return <LoadingState />;
  if (timesheetQuery.error) return <ErrorState message={timesheetQuery.error.message} />;
  if (!timesheet) return <ErrorState message="Could not load the timesheet." />;

  const notify = (text: string, kind: MessageKind = "error") => {
    setMessage(text);
    setMessageKind(kind);
  };
  const resetWeekState = () => {
    setCellEdits({});
    setCellComments({});
    setSelectedDates([]);
    setMessage("");
  };
  const changeWeek = (offset: number) => {
    setWeekStart((current) => addDays(current, offset * 7));
    resetWeekState();
  };
  const selectWeek = (date: string) => {
    setWeekStart(mondayOf(date));
    resetWeekState();
  };
  const updateCell = (key: string, value: string) => setCellEdits((current) => ({ ...current, [key]: value }));

  // Resolves to false when something is invalid or the save failed; true when saved or nothing to save
  const persistEdits = async (quiet = false): Promise<boolean> => {
    const entries: { taskId: string; date: string; minutes: number; comment?: string }[] = [];
    for (const task of tasks) {
      for (const date of dates) {
        const key = cellKey(task.id, date);
        if (!(key in cellEdits) && !(key in cellComments)) continue;
        const oldEntry = entryByCell.get(key);
        const minutes = key in cellEdits ? parseDuration(cellEdits[key]) : (oldEntry?.minutes ?? 0);
        if (minutes === null) {
          notify(`Enter a valid duration for ${task.name} on ${displayDate(date)}.`);
          return false;
        }
        const comment = (cellComments[key] ?? oldEntry?.comment ?? "").trim();
        if (minutes > 0 && !comment) {
          notify(`Add a comment for ${task.name} on ${displayDate(date)} before continuing.`);
          return false;
        }
        if (minutes !== (oldEntry?.minutes ?? 0) || comment !== (oldEntry?.comment ?? "")) {
          entries.push({ taskId: task.id, date, minutes, comment });
        }
      }
    }
    if (!entries.length) {
      if (!quiet) notify("There are no changes to save.", "error");
      return true;
    }
    try {
      await saveMutation.mutateAsync({ weekStart, entries });
      setCellEdits({});
      setCellComments({});
      if (!quiet) notify("Timesheet saved.", "success");
      return true;
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save the timesheet.");
      return false;
    }
  };

  const save = async () => {
    setMessage("");
    await persistEdits();
  };

  const submit = async () => {
    setMessage("");
    if (dailySubmission && selectedDates.length === 0) {
      notify("Select at least one day to submit.");
      return;
    }
    if (!(await persistEdits(true))) return;
    try {
      await submitMutation.mutateAsync({ weekStart, dates: dailySubmission ? selectedDates : undefined });
      setSelectedDates([]);
      notify(dailySubmission ? "Selected days submitted for review." : "Timesheet submitted for review.", "success");
    } catch (error) {
      const text = error instanceof Error ? error.message : "Could not submit the timesheet.";
      notify(
        text === "Nothing to submit"
          ? "Nothing to submit. Enter hours with a comment first, or this week is already submitted."
          : text,
      );
    }
  };

  const addTask = (id: string) => {
    setSelectedTaskIds((current) => (current.includes(id) ? current : [...current, id]));
    setShowPicker(false);
  };

  const copyLastWeek = () => {
    const previous = previousWeekQuery.data;
    if (!previous) return;
    setSelectedTaskIds((current) => [...new Set([...current, ...previous.rows.map((row) => row.task.id)])]);
    const copied: Record<string, string> = {};
    for (const row of previous.rows) {
      for (const entry of row.entries) {
        if (entry.minutes > 0) copied[cellKey(row.task.id, addDays(entry.date, 7))] = formatMinutes(entry.minutes);
      }
    }
    setCellEdits(copied);
    setMessage("Last week's hours copied. Save to keep these entries.");
  };

  const toggleDate = (date: string) =>
    setSelectedDates((current) => (current.includes(date) ? current.filter((d) => d !== date) : [...current, date]));

  return (
    <div className="space-y-5">
      <PageHeader title="All Timesheets" description="Plan, save and submit your time for the selected week." />
      <section className={`${panelClass} overflow-hidden`}>
        <WeekToolbar
          weekStart={weekStart}
          onChangeWeek={changeWeek}
          onSelectWeek={selectWeek}
          onCopyLastWeek={copyLastWeek}
          copyDisabled={previousWeekQuery.isLoading || !previousWeekQuery.data?.rows.length}
        />
        <TotalsStrip totals={timesheet.totals} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="relative">
            <button type="button" className={buttonClass} onClick={() => setShowPicker((shown) => !shown)}>
              + Add Time Entry
            </button>
            {showPicker && (
              <TaskPicker projects={projects} loading={projectsQuery.isLoading} onPick={addTask} onClose={() => setShowPicker(false)} />
            )}
          </div>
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

        {commentCell && (
          <CellCommentPopover
            top={commentCell.top}
            left={commentCell.left}
            value={cellComments[commentCell.key] ?? entryByCell.get(commentCell.key)?.comment ?? ""}
            onChange={(v) => setCellComments((current) => ({ ...current, [commentCell.key]: v }))}
            onClose={() => setCommentCell(null)}
          />
        )}
        {projectsQuery.error && (
          <div className="px-4 pt-3"><ErrorState message={projectsQuery.error.message} /></div>
        )}
        {timesheet.rows.length === 0 && tasks.length === 0 ? (
          <EmptyState
            title="No time entries yet"
            detail="Use Add Time Entry to choose an allocated project and task, then enter your hours for each day."
          />
        ) : (
          <TimesheetGrid
            timesheet={timesheet}
            tasks={tasks}
            dates={dates}
            entryByCell={entryByCell}
            cellEdits={cellEdits}
            cellComments={cellComments}
            dailySubmission={dailySubmission}
            selectedDates={selectedDates}
            onToggleDate={toggleDate}
            onUpdateCell={updateCell}
            onFocusCell={setCommentCell}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-3">
          <span
            aria-live="polite"
            className={`text-sm ${message ? (messageKind === "success" ? "font-medium text-success" : "font-medium text-destructive") : "text-muted-foreground"}`}
          >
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
              disabled={submitMutation.isPending || saveMutation.isPending}
            >
              <Send className="size-4" />
              {submitMutation.isPending ? "Submitting..." : dailySubmission ? "Submit selected days" : "Submit weekly timesheet"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <CommentSummary rows={timesheet.rows} />
        <ActivityPanel
          weekStart={weekStart}
          loading={activityQuery.isLoading}
          error={activityQuery.error}
          items={activityQuery.data}
        />
      </div>
    </div>
  );
}
