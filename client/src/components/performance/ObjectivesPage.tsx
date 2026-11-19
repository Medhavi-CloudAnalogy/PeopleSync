"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FilterX,
  Info,
  Plus,
  Search,
  Target,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import SideDrawer from "@/components/common/SideDrawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  GoalDataSource,
  GoalPriority,
  GoalProgressDirection,
  GoalProgressType,
  GoalScope,
  MyPerformanceGoalsQuery,
} from "@/gql/graphql";
import {
  useCreateGoal,
  useDeleteGoal,
  useMyGoals,
  useUpdateGoal,
  useUpdateGoalProgress,
} from "@/hooks/performance/usePerformance";
import { PerformanceEmpty, PerformanceError, PerformanceLoading } from "./PerformancePageStates";
import { useMe } from "@/hooks/auth/useMe";

type Goal = MyPerformanceGoalsQuery["myGoals"][number];
type StatusLabel = "On track" | "Needs attention" | "At risk" | "Closed" | "Cancelled" | "Not started";
type GoalTypeFilter = "All types" | "Individual" | "Organization";

const STATUS_TONES: Record<StatusLabel, string> = {
  "On track": "bg-success/10 text-success",
  "Needs attention": "bg-warning/15 text-warning",
  "At risk": "bg-destructive/10 text-destructive",
  Closed: "bg-muted text-muted-foreground",
  Cancelled: "bg-muted text-muted-foreground",
  "Not started": "bg-secondary text-secondary-foreground",
};

const CURRENT_QUARTER = getQuarterLabel(new Date().toISOString().slice(0, 10));

function getQuarterLabel(date: string) {
  const [year, month] = date.slice(0, 10).split("-").map(Number);
  return `Q${Math.floor((month - 1) / 3) + 1}-${year}`;
}

function quarterIndex(label: string) {
  const match = /^Q([1-4])-(\d{4})$/.exec(label);
  return match ? Number(match[2]) * 4 + Number(match[1]) - 1 : Number.NaN;
}

function quarterLabelFromIndex(index: number) {
  return `Q${(index % 4) + 1}-${Math.floor(index / 4)}`;
}

function quarterRange(label: string) {
  const match = /^Q([1-4])-(\d{4})$/.exec(label);
  if (!match) return { start: "", end: "" };
  const quarter = Number(match[1]);
  const year = Number(match[2]);
  const month = (quarter - 1) * 3 + 1;
  const lastDay = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
  return {
    start: `${year}-${String(month).padStart(2, "0")}-01`,
    end: `${year}-${String(month + 2).padStart(2, "0")}-${lastDay}`,
  };
}

function formatDate(value: string) {
  const date = value.slice(0, 10);
  return new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(`${date}T00:00:00`)
  );
}

function goalStatus(goal: Goal): StatusLabel {
  if (goal.status === "COMPLETED") return "Closed";
  if (goal.status === "CANCELLED") return "Cancelled";
  if (goal.status === "NOT_STARTED") return "Not started";
  if (goal.progress < 40) return "At risk";
  if (goal.progress < 70) return "Needs attention";
  return "On track";
}

function progressTypeLabel(value: GoalProgressType) {
  return value === "PERCENTAGE" ? "Percentage" : value === "CURRENCY" ? "Currency" : "Number";
}

function progressDirectionLabel(value: GoalProgressDirection) {
  return value === "INCREASE_FROM" ? "Increase from" : "Decrease from";
}

function goalScopeLabel(scope: GoalScope) {
  return scope === "ORGANIZATION" ? "Organization" : "Individual";
}

export default function ObjectivesPage() {
  const meQuery = useMe();
  const goalsQuery = useMyGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const updateProgress = useUpdateGoalProgress();
  const goals = useMemo(() => goalsQuery.data ?? [], [goalsQuery.data]);
  const [selectedTimeframes, setSelectedTimeframes] = useState<string[]>([CURRENT_QUARTER]);
  const [objectiveTimeframe, setObjectiveTimeframe] = useState(CURRENT_QUARTER);
  const [timeframeMenuOpen, setTimeframeMenuOpen] = useState(false);
  const [timeframePickerView, setTimeframePickerView] = useState<"categories" | "quarters">("categories");
  const [timeframeSearch, setTimeframeSearch] = useState("");
  const [timeframeCategory, setTimeframeCategory] = useState<"Active" | "Past" | "Future" | "All" | "Selected">("Active");
  const [expandedTimeframes, setExpandedTimeframes] = useState<string[]>([CURRENT_QUARTER]);
  const [typeFilter, setTypeFilter] = useState<GoalTypeFilter>("All types");
  const [statusFilter, setStatusFilter] = useState<"All statuses" | StatusLabel>("All statuses");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [addStep, setAddStep] = useState(1);
  const [addError, setAddError] = useState<string | null>(null);
  const [progressGoal, setProgressGoal] = useState<Goal | null>(null);
  const [progressValue, setProgressValue] = useState(0);
  const [progressComment, setProgressComment] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<GoalScope>("INDIVIDUAL");
  const [priority, setPriority] = useState<GoalPriority>("MEDIUM");
  const [startDate, setStartDate] = useState(quarterRange(CURRENT_QUARTER).start);
  const [dueDate, setDueDate] = useState(quarterRange(CURRENT_QUARTER).end);
  const [progressType, setProgressType] = useState<GoalProgressType>("PERCENTAGE");
  const [startValue, setStartValue] = useState("0");
  const [endValue, setEndValue] = useState("100");
  const [direction, setDirection] = useState<GoalProgressDirection>("INCREASE_FROM");
  const [metricName, setMetricName] = useState("");
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [dataSource, setDataSource] = useState<GoalDataSource | "">("");
  const [keyResults, setKeyResults] = useState<string[]>([]);
  const [includeInReviews, setIncludeInReviews] = useState(true);
  const [showDescription, setShowDescription] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [tags, setTags] = useState("");

  const ownerName = useMemo(() => {
    if (editingGoal?.employee) {
      return `${editingGoal.employee.firstName} ${editingGoal.employee.lastName}`.trim();
    }
    if (meQuery.data?.employee) {
      return meQuery.data.employee.fullName || `${meQuery.data.employee.firstName} ${meQuery.data.employee.lastName}`.trim();
    }
    if (meQuery.data?.email) {
      const emailName = meQuery.data.email.split("@")[0].replace(/[._-]+/g, " ").trim();
      if (emailName) return emailName.replace(/\b\w/g, (character) => character.toUpperCase());
    }
    const ownedGoal = goals.find((goal) => goal.scope === "INDIVIDUAL" && goal.employee);
    return ownedGoal?.employee
      ? `${ownedGoal.employee.firstName} ${ownedGoal.employee.lastName}`.trim()
      : "Current user";
  }, [editingGoal, goals, meQuery.data]);

  const timeframeGroups = useMemo(() => {
    const currentIndex = quarterIndex(CURRENT_QUARTER);
    const goalIndexes = goals.map((goal) => quarterIndex(getQuarterLabel(goal.startsAt))).filter(Number.isFinite);
    const earliestIndex = Math.min(
      currentIndex - 4,
      ...goalIndexes.filter((index) => index < currentIndex),
    );
    const futureEndIndex = Math.max(currentIndex + 4, ...goalIndexes.filter((index) => index > currentIndex));
    const past = Array.from({ length: Math.max(0, currentIndex - earliestIndex) }, (_, index) =>
      quarterLabelFromIndex(earliestIndex + index)
    );
    const future = Array.from({ length: futureEndIndex - currentIndex }, (_, index) =>
      quarterLabelFromIndex(currentIndex + index + 1)
    );
    return { Active: [CURRENT_QUARTER], Past: past, Future: future, All: [...past, CURRENT_QUARTER, ...future] };
  }, [goals]);
  const timeframeDisplay = selectedTimeframes.length === 0
    ? "Select timeframes"
    : selectedTimeframes.length === 1
      ? selectedTimeframes[0]
      : `${selectedTimeframes.length} timeframes`;
  const timeframeGoals = useMemo(
    () => goals.filter((goal) => selectedTimeframes.includes(getQuarterLabel(goal.startsAt))),
    [goals, selectedTimeframes]
  );
  const visibleGoals = useMemo(() => {
    const term = search.trim().toLowerCase();
    return timeframeGoals.filter((goal) => {
      const matchesType = typeFilter === "All types" || goalScopeLabel(goal.scope) === typeFilter;
      const matchesStatus = statusFilter === "All statuses" || goalStatus(goal) === statusFilter;
      const matchesSearch =
        !term ||
        goal.title.toLowerCase().includes(term) ||
        goal.target.toLowerCase().includes(term) ||
        (goal.description ?? "").toLowerCase().includes(term);
      return matchesType && matchesStatus && matchesSearch;
    });
  }, [search, statusFilter, timeframeGoals, typeFilter]);
  const averageProgress = timeframeGoals.length
    ? Math.round(timeframeGoals.reduce((sum, goal) => sum + goal.progress, 0) / timeframeGoals.length)
    : 0;
  const statusCounts = timeframeGoals.reduce<Record<StatusLabel, number>>(
    (counts, goal) => {
      counts[goalStatus(goal)] += 1;
      return counts;
    },
    { "On track": 0, "Needs attention": 0, "At risk": 0, Closed: 0, Cancelled: 0, "Not started": 0 }
  );

  const resetForm = () => {
    const dates = quarterRange(CURRENT_QUARTER);
    setTitle("");
    setDescription("");
    setObjectiveTimeframe(CURRENT_QUARTER);
    setScope("INDIVIDUAL");
    setPriority("MEDIUM");
    setStartDate(dates.start);
    setDueDate(dates.end);
    setProgressType("PERCENTAGE");
    setStartValue("0");
    setEndValue("100");
    setDirection("INCREASE_FROM");
    setMetricName("");
    setAutoUpdate(false);
    setDataSource("");
    setKeyResults([]);
    setIncludeInReviews(true);
    setShowDescription(false);
    setShowTags(false);
    setTags("");
    setAddError(null);
    setAddStep(1);
  };

  const openAddDrawer = () => {
    resetForm();
    setAddOpen(true);
  };

  const closeAddDrawer = () => {
    setAddOpen(false);
    setEditingGoal(null);
    resetForm();
  };

  const openProgressDialog = (goal: Goal) => {
    setProgressGoal(goal);
    setProgressValue(goal.progress);
    setProgressComment("");
  };

  const openEditDrawer = (goal: Goal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description ?? "");
    setScope(goal.scope);
    setPriority(goal.priority);
    setStartDate(goal.startsAt.slice(0, 10));
    setDueDate(goal.dueAt.slice(0, 10));
    setProgressType(goal.successMetric?.progressType ?? "PERCENTAGE");
    setStartValue(String(goal.successMetric?.startValue ?? 0));
    setEndValue(String(goal.successMetric?.endValue ?? 100));
    setDirection(goal.successMetric?.direction ?? "INCREASE_FROM");
    setMetricName(goal.successMetric?.metricName ?? "");
    setAutoUpdate(goal.successMetric?.autoUpdate ?? false);
    setDataSource(goal.successMetric?.dataSource ?? "");
    setKeyResults(goal.keyResults.map((result) => result.name));
    setShowDescription(Boolean(goal.description));
    setShowTags(false);
    setIncludeInReviews(true);
    setAddStep(1);
    setAddError(null);
    setAddOpen(true);
  };

  const goToMeasurement = () => {
    if (!title.trim()) {
      setAddError("Enter an objective name.");
      return;
    }
    if (!startDate || !dueDate || startDate > dueDate) {
      setAddError("Choose a valid start and end date.");
      return;
    }
    setAddError(null);
    setAddStep(2);
  };

  const createObjective = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!title.trim()) {
      setAddError("Enter an objective name.");
      setAddStep(1);
      return;
    }
    const start = Number(startValue);
    const end = Number(endValue);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start === end) {
      setAddError("Enter different, valid start and end values for the success metric.");
      setAddStep(2);
      return;
    }
    if (autoUpdate && !dataSource) {
      setAddError("Choose a data source for automatic progress updates.");
      setAddStep(2);
      return;
    }
    if (keyResults.some((result) => !result.trim())) {
      setAddError("Enter a name for each key result or remove the empty one.");
      setAddStep(2);
      return;
    }
    try {
      const input = {
        title: title.trim(),
        target: title.trim(),
        description: description.trim() || undefined,
        priority,
        startsAt: startDate,
        dueAt: dueDate,
        keyResults: keyResults.map((result) => result.trim()),
        successMetric: {
          progressType,
          startValue: start,
          endValue: end,
          direction,
          metricName: metricName.trim() || undefined,
          autoUpdate,
          dataSource: autoUpdate ? dataSource || undefined : undefined,
        },
      };
      if (editingGoal) {
        await updateGoal.mutateAsync({ id: editingGoal.id, input });
        toast.success("Objective updated.");
      } else {
        await createGoal.mutateAsync({ input: { ...input, scope } });
        toast.success("Objective added.");
      }
      closeAddDrawer();
    } catch (error) {
      const message = error instanceof Error ? error.message : `Unable to ${editingGoal ? "update" : "add"} objective.`;
      setAddError(message);
      toast.error(message);
    }
  };

  const saveProgress = async () => {
    if (!progressGoal) return;
    try {
      await updateProgress.mutateAsync({ id: progressGoal.id, progress: progressValue, comment: progressComment.trim() || undefined });
      toast.success("Objective progress updated.");
      setProgressGoal(null);
      setProgressComment("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update objective progress.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteGoal.mutateAsync({ id: deleteTarget.id });
      toast.success("Objective deleted.");
      setExpanded((current) => current.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete objective.");
    }
  };

  const clearFilters = () => {
    setTypeFilter("All types");
    setStatusFilter("All statuses");
    setSearch("");
  };

  if (goalsQuery.isLoading) return <PerformanceLoading label="Loading objectives" />;
  if (goalsQuery.error) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <PerformanceError message={goalsQuery.error.message} onRetry={() => void goalsQuery.refetch()} />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">My Objectives</h1>
          <div className="relative">
            <button
              type="button"
              aria-label="Timeframe"
              aria-expanded={timeframeMenuOpen}
              onClick={() => { setTimeframeMenuOpen((open) => !open); setTimeframePickerView("categories"); setTimeframeSearch(""); }}
              className="flex h-10 min-w-56 items-center justify-between gap-3 rounded-md border border-input bg-card px-3 text-sm"
            >
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-2.5 rounded-full ${timeframeCategory === "Active" ? "bg-success" : timeframeCategory === "Past" ? "bg-warning" : timeframeCategory === "Future" ? "bg-sky-500" : "bg-primary"}`} />
                {timeframeCategory} timeframes
              </span>
              <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground" />
            </button>
            {timeframeMenuOpen && (
              <div className="absolute left-0 top-full z-30 mt-1 w-72 overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-lg">
                {timeframePickerView === "categories" ? (
                  <>
                    <label className="flex items-center gap-2 border-b border-border p-3">
                      <Search aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="sr-only">Search timeframe categories</span>
                      <input aria-label="Search timeframe categories" value={timeframeSearch} onChange={(event) => setTimeframeSearch(event.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                    </label>
                    <div className="p-1">
                      {(["Active", "Past", "Future", "All"] as const)
                        .filter((category) => `${category} timeframes`.toLowerCase().includes(timeframeSearch.toLowerCase()))
                        .map((category) => (
                          <button key={category} type="button" onClick={() => { setTimeframeCategory(category); setSelectedTimeframes(timeframeGroups[category]); setExpandedTimeframes(timeframeGroups[category].slice(0, 1)); setTimeframeMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm hover:bg-accent">
                            <span aria-hidden="true" className={`size-2.5 rounded-full ${category === "Active" ? "bg-success" : category === "Past" ? "bg-warning" : category === "Future" ? "bg-sky-500" : "bg-primary"}`} />
                            {category} timeframes
                          </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => { setTimeframePickerView("quarters"); setTimeframeSearch(""); }} className="flex w-full items-center justify-between border-t border-border px-3 py-3 text-sm text-primary hover:bg-accent">
                      Select timeframes <ChevronRight aria-hidden="true" className="size-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => { setTimeframePickerView("categories"); setTimeframeSearch(""); }} className="flex w-full items-center gap-2 px-3 py-3 text-sm text-primary hover:bg-accent">
                      <ChevronLeft aria-hidden="true" className="size-4" />Go back
                    </button>
                    <label className="flex items-center gap-2 border-b border-border p-3">
                      <Search aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="sr-only">Search quarters</span>
                      <input aria-label="Search quarters" value={timeframeSearch} onChange={(event) => setTimeframeSearch(event.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                    </label>
                    <div className="max-h-96 overflow-y-auto p-2">
                      <label className="flex cursor-pointer items-center gap-3 px-2 py-2 text-sm">
                        <input type="checkbox" checked={selectedTimeframes.length === timeframeGroups.All.length} onChange={(event) => setSelectedTimeframes(event.target.checked ? timeframeGroups.All : [])} className="size-4 accent-primary" />
                        Select all
                      </label>
                      {(["Active", "Past", "Future"] as const).map((category) => {
                        const quarters = timeframeGroups[category].filter((quarter) => quarter.toLowerCase().includes(timeframeSearch.toLowerCase()));
                        if (!quarters.length) return null;
                        return (
                          <div key={category}>
                            <h3 className="sticky top-0 -mx-2 mt-1 bg-secondary px-3 py-2 text-xs font-medium text-muted-foreground">{category}</h3>
                            {quarters.map((quarter) => (
                              <label key={quarter} className="flex cursor-pointer items-center gap-3 px-2 py-2.5 text-sm hover:bg-accent">
                                <input
                                  type="checkbox"
                                  checked={selectedTimeframes.includes(quarter)}
                                  onChange={(event) => setSelectedTimeframes((current) => event.target.checked ? [...current, quarter].sort((a, b) => quarterIndex(a) - quarterIndex(b)) : current.filter((value) => value !== quarter))}
                                  className="size-4 accent-primary"
                                />
                                {quarter}
                              </label>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                    <div className="border-t border-border p-2">
                      <Button
                        type="button"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          const selection = [...selectedTimeframes].sort((a, b) => quarterIndex(a) - quarterIndex(b));
                          const matchingCategory = (["Active", "Past", "Future", "All"] as const).find((category) => {
                            const quarters = timeframeGroups[category];
                            return quarters.length === selection.length && quarters.every((quarter, index) => quarter === selection[index]);
                          });
                          setTimeframeCategory(matchingCategory ?? "Selected");
                          setExpandedTimeframes(selection.slice(0, 1));
                          setTimeframeMenuOpen(false);
                        }}
                      >
                        Apply timeframes
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        <Button onClick={openAddDrawer} className="gap-1.5">
          <Plus aria-hidden="true" />
          Add objective
          <ChevronDown aria-hidden="true" className="ml-1 size-4" />
        </Button>
      </div>

      <section aria-label="Objective filters" className="mb-4 grid overflow-hidden rounded-lg border border-border bg-card md:grid-cols-[1fr_1fr_minmax(180px,1.8fr)_auto]">
        <label className="border-b border-border p-3 md:border-b-0 md:border-r">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Objective type</span>
          <select aria-label="Objective type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as GoalTypeFilter)} className="h-6 w-full border-0 bg-transparent p-0 text-sm focus-visible:ring-0">
            <option>All types</option><option>Individual</option><option>Organization</option>
          </select>
        </label>
        <label className="border-b border-border p-3 md:border-b-0 md:border-r">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Status</span>
          <select aria-label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="h-6 w-full border-0 bg-transparent p-0 text-sm focus-visible:ring-0">
            <option>All statuses</option>
            {(Object.keys(statusCounts) as StatusLabel[]).map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 px-3 py-2">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search objectives</span>
          <input aria-label="Search objectives" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </label>
        <Button variant="ghost" size="icon" aria-label="Clear filters" onClick={clearFilters} className="m-2">
          <FilterX aria-hidden="true" />
        </Button>
      </section>

      <section aria-label="Objective summary" className="mb-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-sm font-medium">Average progress</h2>
          <div className="mt-4 flex items-end justify-between gap-4">
            <p className="text-3xl font-semibold tabular-nums">{averageProgress}<span className="ml-1 text-lg font-normal">%</span></p>
            <div role="img" aria-label={`Average objective progress: ${averageProgress}%`} className="h-2 w-2/3 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${averageProgress}%` }} />
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-sm font-medium">Progress by status</h2>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted" aria-label={`${timeframeGoals.length} objectives`}>
            {timeframeGoals.map((goal) => <span key={goal.id} className={`h-full ${goalStatus(goal) === "On track" ? "bg-success" : goalStatus(goal) === "At risk" ? "bg-destructive" : goalStatus(goal) === "Needs attention" ? "bg-warning" : "bg-muted-foreground/60"}`} style={{ width: `${timeframeGoals.length ? 100 / timeframeGoals.length : 0}%` }} />)}
          </div>
          <p className="mt-1 text-right text-xs text-muted-foreground">{timeframeGoals.length} objectives</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.entries(statusCounts) as [StatusLabel, number][]).map(([status, count]) => (
              <span key={status} className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs">
                <span aria-hidden="true" className={`size-1.5 rounded-full ${STATUS_TONES[status].split(" ")[0]}`} />
                {status} · {count}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section aria-label={`${timeframeDisplay} objectives`} className="space-y-1">
        {selectedTimeframes.length === 0 ? (
          <PerformanceEmpty title="No timeframes selected" detail="Select one or more quarters to view objectives." />
        ) : selectedTimeframes.map((quarter) => {
          const quarterGoals = timeframeGoals.filter((goal) => getQuarterLabel(goal.startsAt) === quarter);
          const quarterVisibleGoals = visibleGoals.filter((goal) => getQuarterLabel(goal.startsAt) === quarter);
          const quarterProgress = quarterGoals.length
            ? Math.round(quarterGoals.reduce((sum, goal) => sum + goal.progress, 0) / quarterGoals.length)
            : 0;
          const quarterExpanded = expandedTimeframes.includes(quarter);
          return (
            <div key={quarter}>
              <div className="flex min-h-14 items-center gap-2 px-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`${quarterExpanded ? "Collapse" : "Expand"} ${quarter}`}
                  aria-expanded={quarterExpanded}
                  onClick={() => setExpandedTimeframes((current) => quarterExpanded ? current.filter((value) => value !== quarter) : [...current, quarter])}
                >
                  {quarterExpanded ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                </Button>
                <h2 className="text-sm font-semibold">{quarter}</h2>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${quarterProgress}%` }} />
                </div>
                <span className="text-xs tabular-nums">{quarterProgress}%</span>
                <Info aria-hidden="true" className="size-3.5 text-muted-foreground" />
              </div>
              {quarterExpanded && (
                <div className="overflow-hidden rounded-md border border-border bg-card">
                  {quarterVisibleGoals.length > 0 ? (
                    <ul className="divide-y divide-border">
                      {quarterVisibleGoals.map((goal) => {
                        const isExpanded = expanded.includes(goal.id);
                        const status = goalStatus(goal);
                        return (
                          <li key={goal.id}>
                            <div className="grid min-h-[58px] grid-cols-[minmax(240px,1fr)_112px_132px_72px_180px] items-center gap-3 px-4 py-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <Button variant="ghost" size="icon-xs" aria-label={`${isExpanded ? "Collapse" : "Expand"} ${goal.title}`} onClick={() => setExpanded((current) => isExpanded ? current.filter((id) => id !== goal.id) : [...current, goal.id])}>
                                  {isExpanded ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                                </Button>
                                <Target aria-hidden="true" className="size-4 shrink-0 text-primary" />
                                <span className="truncate font-medium">{goal.title}</span>
                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${STATUS_TONES[status]}`}>{status}</span>
                              </div>
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><UserRound aria-hidden="true" className="size-3.5" />{goalScopeLabel(goal.scope)}</span>
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays aria-hidden="true" className="size-3.5" />Due {formatDate(goal.dueAt)}</span>
                              <span className="text-xs text-muted-foreground">{goal.employee ? `${goal.employee.firstName} ${goal.employee.lastName}` : "Organization"}</span>
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${goal.progress}%` }} /></div>
                                <span className="w-9 text-right text-xs font-semibold tabular-nums">{goal.progress}%</span>
                              </div>
                            </div>
                            {isExpanded && (
                              <div className="flex flex-wrap items-start justify-between gap-4 border-t border-border bg-muted/30 px-14 py-3 text-xs">
                                <div>
                                  <p className="text-muted-foreground">{goal.description || "No description provided."}</p>
                                  <p className="mt-2"><span className="font-medium">Target:</span> {goal.target}</p>
                                  {goal.successMetric && (
                                    <p className="mt-2">
                                      <span className="font-medium">Success metric:</span>{" "}
                                      {goal.successMetric.metricName || progressTypeLabel(goal.successMetric.progressType)}
                                      {" · "}{goal.successMetric.startValue} to {goal.successMetric.endValue}
                                      {" · "}{progressDirectionLabel(goal.successMetric.direction).toLowerCase()}
                                      {goal.successMetric.autoUpdate && goal.successMetric.dataSource ? ` · Auto-updated from ${goal.successMetric.dataSource}` : ""}
                                    </p>
                                  )}
                                  {goal.keyResults.length > 0 && <ul className="mt-2 list-inside list-disc">{goal.keyResults.map((result) => <li key={result.id}>{result.name}</li>)}</ul>}
                                  {goal.history.length > 0 && (
                                    <div className="mt-3">
                                      <p className="font-medium">Progress history</p>
                                      <ul className="mt-1 space-y-1">
                                        {goal.history.map((entry) => <li key={entry.id}>{entry.progress}% · {formatDate(entry.createdAt)}{entry.comment ? ` · ${entry.comment}` : ""}</li>)}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button size="sm" variant="outline" onClick={() => openEditDrawer(goal)}>Edit</Button>
                                  <Button size="sm" variant="outline" onClick={() => openProgressDialog(goal)}>Update progress</Button>
                                  <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(goal)}>Delete</Button>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : quarterGoals.length > 0 ? (
                    <p className="px-4 py-4 text-sm text-muted-foreground">No objectives match these filters.</p>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                      <p className="flex items-center gap-2"><Target aria-hidden="true" className="size-5 text-muted-foreground" />There are no objectives added in this timeframe.</p>
                      <Button type="button" size="sm" variant="outline" onClick={openAddDrawer}><Plus aria-hidden="true" />Add Objectives</Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <SideDrawer
        open={addOpen}
        title={<><Target aria-hidden="true" className="size-5" />{editingGoal ? "Edit Objective" : "Add Objective"}</>}
        onClose={closeAddDrawer}
        maxWidthClass="data-[side=right]:sm:max-w-[920px]"
        footer={
          <>
            <div className="ml-auto flex items-center gap-2">
              {addStep === 2 && <Button type="button" variant="outline" onClick={() => { setAddStep(1); setAddError(null); }}><ChevronLeft aria-hidden="true" />Back</Button>}
              {addStep === 1
                ? <Button type="button" onClick={goToMeasurement}>Next<ChevronRight aria-hidden="true" /></Button>
                : <Button type="button" disabled={createGoal.isPending || updateGoal.isPending} onClick={() => void createObjective()}>{createGoal.isPending || updateGoal.isPending ? "Saving..." : editingGoal ? "Save changes" : "Add"}</Button>}
            </div>
          </>
        }
      >
        <div className="-mx-6 -my-5 flex min-h-[calc(100vh-7.5rem)] flex-1">
          <nav aria-label="Objective creation steps" className="hidden w-64 shrink-0 border-r border-border bg-muted/30 p-5 md:block">
            {[{ step: 1, label: "Objective details" }, { step: 2, label: "Success measurement" }].map(({ step, label }) => (
              <button key={step} type="button" aria-current={addStep === step ? "step" : undefined} onClick={() => { setAddStep(step); setAddError(null); }} className={`mb-2 flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm ${addStep === step ? "bg-primary/15 font-semibold text-foreground" : "text-muted-foreground hover:bg-muted"}`}>
                <span aria-hidden="true" className={`flex size-5 items-center justify-center rounded-full border text-xs ${addStep === step ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>{step === 1 && addStep === 2 && title.trim() ? <Check aria-hidden="true" className="size-3.5" /> : step}</span>
                {label}
              </button>
            ))}
          </nav>
          <form onSubmit={createObjective} className="min-w-0 flex-1 px-5 py-5 md:px-8">
            <h2 className="mb-6 text-base font-semibold">{addStep === 1 ? "Objective details" : "Success metric"}</h2>
            {addStep === 1 ? (
              <div className="max-w-3xl space-y-5">
                <label className="block space-y-2 text-sm">
                  <span className="flex items-center gap-2 font-medium"><Target aria-hidden="true" className="size-4 text-primary" />What do you want to achieve?</span>
                  <input autoFocus aria-label="Objective name" maxLength={120} value={title} onChange={(event) => { setTitle(event.target.value); setAddError(null); }} placeholder="e.g. Improve customer satisfaction" className="h-11 w-full rounded-md border border-input bg-background px-3" />
                  {addError && addError.includes("objective name") && <span className="block text-xs text-destructive">Objective title is required</span>}
                </label>
                <button type="button" onClick={() => setShowDescription(true)} className="flex items-center gap-1.5 text-sm font-medium text-primary">
                  <Plus aria-hidden="true" className="size-4" />Add description <span className="font-normal text-muted-foreground">(Optional)</span>
                </button>
                {(description || showDescription) && (
                  <label className="block space-y-2 text-sm"><span className="font-medium">Description <span className="font-normal text-muted-foreground">(Optional)</span></span><textarea aria-label="Objective description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Describe the objective" className="w-full rounded-md border border-input bg-background px-3 py-2" /></label>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-2 text-sm"><span className="font-medium">Type</span><select aria-label="Objective type" value={scope} onChange={(event) => setScope(event.target.value as GoalScope)} className="w-full"><option value="INDIVIDUAL">Individual</option><option value="ORGANIZATION">Organization</option></select></label>
                  <div role="group" aria-label="Owner" className="block space-y-2 text-sm">
                    <span className="font-medium">Owner</span>
                    <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3">
                      <UserRound aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span>{ownerName}</span>
                    </div>
                  </div>
                  <label className="block space-y-2 text-sm"><span className="font-medium">Timeframe</span><select aria-label="Timeframe" value={objectiveTimeframe} onChange={(event) => { setObjectiveTimeframe(event.target.value); const range = quarterRange(event.target.value); if (range.start) { setStartDate(range.start); setDueDate(range.end); } }} className="w-full">{timeframeGroups.All.map((value) => <option key={value}>{value}</option>)}</select></label>
                  <fieldset className="space-y-2 text-sm">
                    <legend className="font-medium">Start and end date</legend>
                    <div className="grid grid-cols-2 gap-2">
                      <input aria-label="Start date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="h-9 min-w-0 rounded-md border border-input bg-background px-2" />
                      <input aria-label="End date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-9 min-w-0 rounded-md border border-input bg-background px-2" />
                    </div>
                  </fieldset>
                </div>
                <button type="button" onClick={() => setShowTags((current) => !current)} className="flex items-center gap-2 text-sm text-primary">
                  <ChevronRight aria-hidden="true" className={`size-4 transition-transform ${showTags ? "rotate-90" : ""}`} />Show tags
                </button>
                {showTags && <label className="block space-y-2 text-sm"><span className="font-medium">Tags</span><input aria-label="Objective tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Add tags separated by commas" className="h-10 w-full rounded-md border border-input bg-background px-3" /></label>}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeInReviews} onChange={(event) => setIncludeInReviews(event.target.checked)} className="size-4 accent-primary" />Include this objective in performance reviews</label>
              </div>
            ) : (
              <div className="max-w-3xl space-y-5">
                <section aria-labelledby="success-metric-heading" className="rounded-md border border-border p-4">
                  <h3 id="success-metric-heading" className="mb-4 text-sm font-semibold">Success metric</h3>
                  <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <label className="block space-y-2 text-sm"><span className="font-medium">Progress type</span><select aria-label="Progress type" value={progressType} onChange={(event) => setProgressType(event.target.value as GoalProgressType)} className="w-full"><option value="PERCENTAGE">Percentage</option><option value="NUMBER">Number</option><option value="CURRENCY">Currency</option></select></label>
                    <fieldset className="space-y-2 text-sm">
                      <legend className="font-medium">Start and end value</legend>
                      <div className="grid h-10 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] overflow-hidden rounded-md border border-input bg-background">
                        <input aria-label="Start value" type="number" step="any" value={startValue} onChange={(event) => setStartValue(event.target.value)} className="h-full min-w-0 border-0 bg-transparent px-3 outline-none focus:ring-0" />
                        <span className="self-center rounded bg-secondary px-2 py-1 text-xs text-muted-foreground">To</span>
                        <input aria-label="End value" type="number" step="any" value={endValue} onChange={(event) => setEndValue(event.target.value)} className="h-full min-w-0 border-0 bg-transparent px-3 outline-none focus:ring-0" />
                      </div>
                    </fieldset>
                    <label className="block space-y-2 text-sm"><span className="font-medium">Progress direction</span><select aria-label="Progress direction" value={direction} onChange={(event) => setDirection(event.target.value as GoalProgressDirection)} className="w-full"><option value="INCREASE_FROM">Increase from</option><option value="DECREASE_FROM">Decrease from</option></select></label>
                    <label className="block space-y-2 text-sm"><span className="font-medium">Metric name <span className="font-normal text-muted-foreground">(Optional)</span></span><input aria-label="Metric name" value={metricName} onChange={(event) => setMetricName(event.target.value)} placeholder="e.g. Customer satisfaction" className="h-9 w-full rounded-md border border-input bg-background px-3" /></label>
                    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={autoUpdate} onChange={(event) => setAutoUpdate(event.target.checked)} className="size-4 accent-primary" />Auto-update progress from a data source</label>
                    <label className="block space-y-2 text-sm sm:col-span-2"><span className="sr-only">Data source</span><select aria-label="Data source" value={dataSource} onChange={(event) => setDataSource(event.target.value as GoalDataSource | "")} disabled={!autoUpdate} className="w-full sm:max-w-xs"><option value="">Select a data source</option><option value="JIRA">Jira</option><option value="SALESFORCE">Salesforce</option><option value="GITHUB">GitHub</option></select></label>
                  </div>
                </section>
                <section aria-labelledby="key-results-heading">
                  <h3 id="key-results-heading" className="sr-only">Key results</h3>
                  <div className="space-y-2">{keyResults.map((result, index) => <label key={index} className="flex gap-2"><span className="sr-only">Key result {index + 1}</span><input aria-label={`Key result ${index + 1}`} value={result} onChange={(event) => setKeyResults((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} placeholder="Add a key result" className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3" /><Button type="button" size="sm" variant="ghost" onClick={() => setKeyResults((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button></label>)}</div>
                  <Button type="button" variant="ghost" size="sm" className="mt-2 px-0 text-primary" onClick={() => setKeyResults((current) => [...current, ""])}> <Plus aria-hidden="true" className="size-4" />Add key result</Button>
                </section>
              </div>
            )}
            {addError && <p role="alert" className="mt-4 text-sm text-destructive">{addError}</p>}
          </form>
        </div>
      </SideDrawer>

      <Dialog open={!!progressGoal} onOpenChange={(open) => { if (!open) { setProgressGoal(null); setProgressComment(""); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Update objective progress</DialogTitle><DialogDescription>{progressGoal?.title}</DialogDescription></DialogHeader>
          <label className="block space-y-2 text-sm"><span>Progress: {progressValue}%</span><input aria-label="Objective progress" type="range" min={0} max={100} value={progressValue} onChange={(event) => setProgressValue(Number(event.target.value))} className="w-full accent-primary" /></label>
          <label className="block space-y-2 text-sm"><span>Update note <span className="font-normal text-muted-foreground">(Optional)</span></span><textarea aria-label="Progress note" value={progressComment} onChange={(event) => setProgressComment(event.target.value)} rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2" /></label>
          <DialogFooter><Button variant="outline" onClick={() => { setProgressGoal(null); setProgressComment(""); }}>Cancel</Button><Button onClick={() => void saveProgress()} disabled={updateProgress.isPending}>{updateProgress.isPending ? "Saving..." : "Save progress"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete objective?</DialogTitle><DialogDescription>This will permanently delete “{deleteTarget?.title}” and its progress history.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="destructive" onClick={() => void confirmDelete()} disabled={deleteGoal.isPending}>{deleteGoal.isPending ? "Deleting..." : "Delete objective"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
