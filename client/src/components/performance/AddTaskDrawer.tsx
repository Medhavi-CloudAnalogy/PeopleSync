"use client";

import { useState, type FormEvent } from "react";
import { ChevronDown, ClipboardList, ListChecks, Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import SideDrawer from "@/components/common/SideDrawer";
import type { GoalKeyResultCreateInput } from "@/gql/graphql";
import type { MyPerformanceGoalsQuery } from "@/gql/graphql";

type Goal = MyPerformanceGoalsQuery["myGoals"][number];
type TaskParent = Pick<Goal, "id" | "title" | "scope" | "startsAt" | "dueAt" | "employee" | "successMetric">;

function getQuarterLabel(value: string) {
  const [year, month] = value.slice(0, 10).split("-").map(Number);
  return `Q${Math.floor((month - 1) / 3) + 1}-${year}`;
}

export default function AddTaskDrawer({
  parent,
  itemLabel,
  ownerName,
  open,
  isSaving,
  onClose,
  onSave,
}: {
  parent: TaskParent;
  itemLabel: "Task" | "Sub-objective";
  ownerName: string;
  open: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (goalId: string, input: GoalKeyResultCreateInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [showDescription, setShowDescription] = useState(false);
  const [startsAt, setStartsAt] = useState(parent.startsAt.slice(0, 10));
  const [dueAt, setDueAt] = useState(parent.dueAt.slice(0, 10));
  const [progressType, setProgressType] = useState<GoalKeyResultCreateInput["successMetric"]["progressType"]>(parent.successMetric?.progressType ?? "PERCENTAGE");
  const [direction, setDirection] = useState<GoalKeyResultCreateInput["successMetric"]["direction"]>(parent.successMetric?.direction ?? "INCREASE_FROM");
  const [startValue, setStartValue] = useState(String(parent.successMetric?.startValue ?? 0));
  const [endValue, setEndValue] = useState(String(parent.successMetric?.endValue ?? 100));
  const [metricName, setMetricName] = useState("");
  const [showMetricName, setShowMetricName] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError(`Enter a ${itemLabel.toLowerCase()} name.`);
      return;
    }
    if (!startsAt || !dueAt || startsAt > dueAt) {
      setError("Choose a valid start and end date.");
      return;
    }
    const start = Number(startValue);
    const end = Number(endValue);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start === end) {
      setError("Enter different, valid start and end values.");
      return;
    }
    if ((direction === "INCREASE_FROM" && end <= start) || (direction === "DECREASE_FROM" && end >= start)) {
      setError(direction === "INCREASE_FROM" ? "The target must be greater than the start value." : "The target must be less than the start value.");
      return;
    }
    if (progressType === "PERCENTAGE" && (start < 0 || start > 100 || end < 0 || end > 100)) {
      setError("Percentage values must be between 0 and 100.");
      return;
    }
    setError(null);
    await onSave(parent.id, {
      name: name.trim(),
      description: description.trim() || null,
      scope: parent.scope,
      priority: "MEDIUM",
      startsAt,
      dueAt,
      successMetric: {
        progressType,
        startValue: start,
        endValue: end,
        direction,
        metricName: metricName.trim() || null,
        autoUpdate: false,
        dataSource: null,
      },
    });
  }

  return (
    <SideDrawer
      open={open}
      title={<><ListChecks aria-hidden="true" className="size-5" />Add {itemLabel}</>}
      onClose={onClose}
      maxWidthClass="data-[side=right]:sm:max-w-[768px]"
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button type="submit" form="add-objective-task-form" disabled={isSaving || !parent}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </>
      )}
    >
      <form id="add-objective-task-form" onSubmit={(event) => void submit(event)} className="space-y-4">
          <div className="flex items-center gap-3 rounded-md border border-primary/30 bg-primary/5 p-4">
            <Target aria-hidden="true" className="size-6 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{parent.title}</p>
              <p className="text-sm text-muted-foreground">This will become the parent of the {itemLabel.toLowerCase()} you&apos;re creating</p>
            </div>
          </div>

          <section className="relative space-y-5 rounded-md border border-border p-5 pl-16">
            <ChevronDown aria-hidden="true" className="absolute left-5 top-5 size-5 text-muted-foreground" />
            <label className="block space-y-2">
              <span className="flex items-center gap-2 font-medium">
                <ClipboardList aria-hidden="true" className="size-4 text-primary" />
                What action do you plan to take?
              </span>
              <input
                autoFocus
                aria-label="Task name"
                maxLength={200}
                value={name}
                onChange={(event) => { setName(event.target.value); setError(null); }}
                placeholder="e.g. Increase Net Promoter Score (NPS) from 40 - 70"
                className="h-12 w-full rounded-md border border-input bg-background px-3 focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </label>

            {showDescription ? (
              <label className="block space-y-2">
                <span className="font-medium">Description (Optional)</span>
                <textarea
                  aria-label="Task description"
                  maxLength={2000}
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2"
                />
              </label>
            ) : (
              <button type="button" onClick={() => setShowDescription(true)} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                <Plus aria-hidden="true" className="size-4" />Add description <span className="text-muted-foreground">(Optional)</span>
              </button>
            )}

            <label className="block max-w-sm space-y-2">
              <span className="text-sm font-medium">Owner</span>
              <span className="flex h-12 items-center rounded-md border border-input bg-background px-3 font-medium">
                {ownerName}
              </span>
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <span className="block text-sm font-medium">Timeframe</span>
                <span className="flex h-12 items-center rounded-md border border-input bg-background px-3">
                  {getQuarterLabel(startsAt || parent.startsAt)}
                </span>
              </div>
              <label className="space-y-2">
                <span className="block text-sm font-medium">Start and end date</span>
                <span className="flex h-12 items-center rounded-md border border-input bg-background px-2">
                  <input aria-label="Task start date" type="date" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="h-full min-w-0 flex-1 bg-transparent px-1" />
                  <span className="px-1 text-muted-foreground">-</span>
                  <input aria-label="Task end date" type="date" value={dueAt} onChange={(event) => setDueAt(event.target.value)} className="h-full min-w-0 flex-1 bg-transparent px-1" />
                </span>
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2">
                <span className="block text-sm font-medium">Progress metric type</span>
                <select aria-label="Progress metric type" value={progressType} onChange={(event) => setProgressType(event.target.value as typeof progressType)} className="h-12 w-full rounded-md border border-input bg-background px-3">
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="NUMBER">Number</option>
                  <option value="CURRENCY">Currency</option>
                </select>
              </label>
              <fieldset className="space-y-2">
                <label className="flex items-center gap-1 text-sm font-medium">
                  Target is to
                  <select aria-label="Target direction" value={direction} onChange={(event) => setDirection(event.target.value as typeof direction)} className="rounded border-0 bg-transparent p-0 text-primary">
                    <option value="INCREASE_FROM">Increase from</option>
                    <option value="DECREASE_FROM">Decrease from</option>
                  </select>
                </label>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md border border-input px-3">
                  <input aria-label="Start value" inputMode="decimal" value={startValue} onChange={(event) => setStartValue(event.target.value)} className="h-12 min-w-0 bg-transparent" />
                  <span className="rounded bg-primary/15 px-2 py-1 text-xs text-primary">To</span>
                  <input aria-label="End value" inputMode="decimal" value={endValue} onChange={(event) => setEndValue(event.target.value)} className="h-12 min-w-0 bg-transparent text-right" />
                </div>
              </fieldset>
            </div>

            {showMetricName ? (
              <label className="block max-w-sm space-y-2">
                <span className="text-sm font-medium">Metric name (Optional)</span>
                <input aria-label="Metric name" maxLength={120} value={metricName} onChange={(event) => setMetricName(event.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3" />
              </label>
            ) : (
              <button type="button" onClick={() => setShowMetricName(true)} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                <Plus aria-hidden="true" className="size-4" />Add metric name <span className="text-muted-foreground">(Optional)</span>
              </button>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </section>
      </form>
    </SideDrawer>
  );
}
