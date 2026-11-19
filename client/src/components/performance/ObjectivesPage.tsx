"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  CircleAlert,
  Check,
  CalendarDays,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Ellipsis,
  FilterX,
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

type ObjectiveStatus = "On track" | "Needs attention" | "At risk" | "Closed" | "Not started";
type ProgressType = "Percentage" | "Number" | "Currency";
type ProgressDirection = "Increase from" | "Decrease from";
type SuccessMetric = {
  progressType: ProgressType;
  startValue: number;
  endValue: number;
  direction: ProgressDirection;
  metricName?: string;
  autoUpdate: boolean;
  dataSource?: string;
};
type Objective = {
  id: string;
  title: string;
  description: string;
  type: "Individual" | "Team" | "Department";
  dueDate: string;
  progress: number;
  tags: string[];
  published: boolean;
  timeframe: string;
  successMetric?: SuccessMetric;
  keyResults?: string[];
  owner?: string;
  startDate?: string;
  includeInReviews?: boolean;
  draft?: boolean;
};

const TIMEFRAMES = [
  { value: "Q4-2026", start: "2026-10-01", end: "2026-12-31" },
  { value: "Q3-2026", start: "2026-07-01", end: "2026-09-30" },
];

const INITIAL_OBJECTIVES: Objective[] = [
  {
    id: "obj-1",
    title: "Technical Learning & AI Enablement",
    description: "Build practical capability in current AI tools and apply it to team workflows.",
    type: "Individual",
    dueDate: "2026-12-31",
    progress: 0,
    tags: ["Learning", "AI"],
    published: false,
    timeframe: "Q4-2026",
  },
  {
    id: "obj-2",
    title: "AI Enablement",
    description: "Identify and deliver opportunities to use AI in day-to-day work.",
    type: "Individual",
    dueDate: "2026-12-31",
    progress: 0,
    tags: ["AI"],
    published: false,
    timeframe: "Q4-2026",
  },
  {
    id: "obj-3",
    title: "Client Interview Readiness",
    description: "Improve client interview preparation and demonstrate role-specific expertise.",
    type: "Individual",
    dueDate: "2026-12-31",
    progress: 0,
    tags: ["Client"],
    published: false,
    timeframe: "Q4-2026",
  },
  {
    id: "obj-4",
    title: "Billability And Utilisation",
    description: "Maintain healthy billability and utilisation across assigned engagements.",
    type: "Individual",
    dueDate: "2026-12-31",
    progress: 0,
    tags: ["Utilization"],
    published: false,
    timeframe: "Q4-2026",
  },
];

const statusFor = (progress: number): ObjectiveStatus => {
  if (progress === 100) return "Closed";
  if (progress === 0) return "Not started";
  if (progress < 40) return "At risk";
  if (progress < 70) return "Needs attention";
  return "On track";
};

const STATUS_TONES: Record<ObjectiveStatus, string> = {
  "On track": "bg-success/10 text-success",
  "Needs attention": "bg-warning/15 text-warning",
  "At risk": "bg-destructive/10 text-destructive",
  Closed: "bg-muted text-muted-foreground",
  "Not started": "bg-secondary text-secondary-foreground",
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(`${date}T00:00:00`)
  );

export default function ObjectivesPage() {
  const [objectives, setObjectives] = useState(INITIAL_OBJECTIVES);
  const [timeframe, setTimeframe] = useState("Q4-2026");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [tagFilter, setTagFilter] = useState("All tags");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [addStep, setAddStep] = useState(1);
  const [progressId, setProgressId] = useState<string | null>(null);
  const [progressValue, setProgressValue] = useState(0);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newType, setNewType] = useState<Objective["type"]>("Individual");
  const [newOwner, setNewOwner] = useState("Me");
  const [newTimeframe, setNewTimeframe] = useState("Q4-2026");
  const [newStartDate, setNewStartDate] = useState("2026-10-01");
  const [newDueDate, setNewDueDate] = useState("2026-12-31");
  const [newTags, setNewTags] = useState("");
  const [newProgressType, setNewProgressType] = useState<ProgressType>("Percentage");
  const [newStartValue, setNewStartValue] = useState("0");
  const [newEndValue, setNewEndValue] = useState("100");
  const [newProgressDirection, setNewProgressDirection] = useState<ProgressDirection>("Increase from");
  const [newMetricName, setNewMetricName] = useState("");
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [dataSource, setDataSource] = useState("");
  const [keyResults, setKeyResults] = useState<string[]>([]);
  const [includeInReviews, setIncludeInReviews] = useState(true);
  const [showDescription, setShowDescription] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const timeframeObjectives = useMemo(
    () => objectives.filter((objective) => objective.timeframe === timeframe),
    [objectives, timeframe]
  );
  const visibleObjectives = useMemo(() => {
    const term = search.trim().toLowerCase();
    return timeframeObjectives.filter((objective) => {
      const matchesType = typeFilter === "All types" || objective.type === typeFilter;
      const matchesStatus = statusFilter === "All statuses" || statusFor(objective.progress) === statusFilter;
      const matchesTag = tagFilter === "All tags" || objective.tags.includes(tagFilter);
      const matchesSearch =
        !term ||
        objective.title.toLowerCase().includes(term) ||
        objective.description.toLowerCase().includes(term) ||
        objective.tags.some((tag) => tag.toLowerCase().includes(term));
      return matchesType && matchesStatus && matchesTag && matchesSearch;
    });
  }, [search, statusFilter, tagFilter, timeframeObjectives, typeFilter]);
  const averageProgress = timeframeObjectives.length
    ? Math.round(timeframeObjectives.reduce((total, item) => total + item.progress, 0) / timeframeObjectives.length)
    : 0;
  const statusCounts = timeframeObjectives.reduce<Record<ObjectiveStatus, number>>(
    (counts, objective) => {
      counts[statusFor(objective.progress)] += 1;
      return counts;
    },
    { "On track": 0, "Needs attention": 0, "At risk": 0, Closed: 0, "Not started": 0 }
  );
  const tags = Array.from(new Set(timeframeObjectives.flatMap((objective) => objective.tags))).sort();
  const allVisibleSelected = visibleObjectives.length > 0 && visibleObjectives.every((item) => selected.includes(item.id));
  const progressObjective = objectives.find((objective) => objective.id === progressId);

  const toggleExpanded = (id: string) => {
    setExpanded((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  const toggleSelected = (id: string) => {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelected((current) => current.filter((id) => !visibleObjectives.some((item) => item.id === id)));
    } else {
      setSelected((current) => Array.from(new Set([...current, ...visibleObjectives.map((item) => item.id)])));
    }
  };

  const closeAddDrawer = () => {
    setAddOpen(false);
    setAddStep(1);
    setAddError(null);
  };

  const openAddDrawer = () => {
    const activeTimeframe = TIMEFRAMES.find((item) => item.value === timeframe) ?? TIMEFRAMES[0];
    setAddStep(1);
    setAddError(null);
    setNewTimeframe(activeTimeframe.value);
    setNewStartDate(activeTimeframe.start);
    setNewDueDate(activeTimeframe.end);
    setAddOpen(true);
  };

  const goToMeasurement = () => {
    if (!newStartDate || !newDueDate || newStartDate > newDueDate) {
      setAddError("Choose a valid start and end date.");
      return;
    }
    setAddError(null);
    setAddStep(2);
  };

  const addKeyResult = () => {
    if (!newTitle.trim()) {
      toast.error("Enter the objective title before adding a key result.");
      return;
    }
    setKeyResults((current) => [...current, ""]);
    setAddError(null);
  };

  const createObjective = (draft: boolean) => {
    const title = newTitle.trim();
    if (!title) {
      setAddError("Enter an objective name to save this objective.");
      setAddStep(1);
      return;
    }
    const startValue = Number(newStartValue);
    const endValue = Number(newEndValue);
    if (!newStartValue.trim() || !newEndValue.trim() || !Number.isFinite(startValue) || !Number.isFinite(endValue) || startValue === endValue) {
      setAddError("Enter different, valid start and end values for the success metric.");
      setAddStep(2);
      return;
    }
    if (autoUpdate && !dataSource) {
      setAddError("Choose a data source for automatic progress updates.");
      setAddStep(2);
      return;
    }
    if (!draft && keyResults.some((result) => !result.trim())) {
      setAddError("Enter a name for each key result or remove the empty one.");
      return;
    }
    if (!newStartDate || !newDueDate || newStartDate > newDueDate) {
      setAddError("Choose a valid start and end date.");
      setAddStep(1);
      return;
    }
    const tagsForNewObjective = newTags.split(",").map((tag) => tag.trim()).filter(Boolean);
    setObjectives((current) => [
      {
        id: `obj-${Date.now()}`,
        title,
        description: newDescription.trim(),
        type: newType,
        dueDate: newDueDate,
        startDate: newStartDate,
        owner: newOwner.trim() || "Me",
        progress: 0,
        tags: tagsForNewObjective,
        published: false,
        timeframe: newTimeframe,
        successMetric: {
          progressType: newProgressType,
          startValue,
          endValue,
          direction: newProgressDirection,
          metricName: newMetricName || undefined,
          autoUpdate,
          dataSource: autoUpdate ? dataSource : undefined,
        },
        keyResults: keyResults.map((result) => result.trim()).filter(Boolean),
        includeInReviews,
        draft,
      },
      ...current,
    ]);
    setNewTitle("");
    setNewDescription("");
    setNewType("Individual");
    setNewOwner("Me");
    setNewTimeframe("Q4-2026");
    setNewStartDate("2026-10-01");
    setNewDueDate("2026-12-31");
    setNewTags("");
    setNewProgressType("Percentage");
    setNewStartValue("0");
    setNewEndValue("100");
    setNewProgressDirection("Increase from");
    setNewMetricName("");
    setAutoUpdate(false);
    setDataSource("");
    setKeyResults([]);
    setIncludeInReviews(true);
    setShowDescription(false);
    setShowTags(false);
    closeAddDrawer();
    toast.success(draft ? "Objective saved as draft." : "Objective added.");
  };

  const publishObjectives = () => {
    const ids = selected.length ? selected : timeframeObjectives.map((item) => item.id);
    setObjectives((current) => current.map((item) => ids.includes(item.id) ? { ...item, published: true } : item));
    setSelected([]);
    toast.success(ids.length === 1 ? "Objective published." : `${ids.length} objectives published.`);
  };

  const openProgressDialog = (objective: Objective) => {
    setProgressId(objective.id);
    setProgressValue(objective.progress);
  };

  const saveProgress = () => {
    if (!progressId) return;
    setObjectives((current) =>
      current.map((item) => item.id === progressId ? { ...item, progress: progressValue } : item)
    );
    setProgressId(null);
    toast.success("Objective progress updated.");
  };

  const clearFilters = () => {
    setTypeFilter("All types");
    setStatusFilter("All statuses");
    setTagFilter("All tags");
    setSearch("");
  };

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">My Objectives</h1>
          <label className="relative">
            <span className="sr-only">Timeframe</span>
            <select
              aria-label="Timeframe"
              value={timeframe}
              onChange={(event) => setTimeframe(event.target.value)}
              className="h-9 min-w-40 rounded-md border border-input bg-card pl-8 pr-8 text-sm"
            >
              <option value="Q4-2026">● Active timeframes</option>
              <option value="Q3-2026">Q3-2026</option>
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-success">●</span>
          </label>
        </div>
        <Button onClick={openAddDrawer} className="gap-1.5">
          <Plus aria-hidden="true" />
          Add objective
          <ChevronDown aria-hidden="true" className="ml-1 size-4" />
        </Button>
      </div>

      <section aria-label="Objective filters" className="mb-4 grid overflow-hidden rounded-lg border border-border bg-card md:grid-cols-[1fr_1fr_1fr_minmax(180px,1.8fr)_auto]">
        <label className="border-b border-border p-3 md:border-b-0 md:border-r">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Objective type</span>
          <select aria-label="Objective type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-6 w-full border-0 bg-transparent p-0 text-sm focus-visible:ring-0">
            <option>All types</option>
            <option>Individual</option>
            <option>Team</option>
            <option>Department</option>
          </select>
        </label>
        <label className="border-b border-border p-3 md:border-b-0 md:border-r">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Status</span>
          <select aria-label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-6 w-full border-0 bg-transparent p-0 text-sm focus-visible:ring-0">
            <option>All statuses</option>
            {Object.keys(statusCounts).map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label className="border-b border-border p-3 md:border-b-0 md:border-r">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Tags</span>
          <select aria-label="Tags" value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} className="h-6 w-full border-0 bg-transparent p-0 text-sm focus-visible:ring-0">
            <option>All tags</option>
            {tags.map((tag) => <option key={tag}>{tag}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 px-3 py-2">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search objectives</span>
          <input
            aria-label="Search objectives"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
            className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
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
            <svg aria-label="Average objective progress chart" role="img" viewBox="0 0 280 72" className="h-16 w-2/3 text-primary">
              <path d="M2 62 L278 5" fill="none" stroke="currentColor" strokeDasharray="4 4" strokeWidth="1.5" />
              <circle cx="2" cy="62" r="2.5" fill="currentColor" />
            </svg>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-sm font-medium">Progress by status</h2>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted" aria-label={`${timeframeObjectives.length} objectives`}>
            {timeframeObjectives.map((item) => (
              <span key={item.id} className={`h-full ${statusFor(item.progress) === "Not started" ? "bg-muted-foreground/60" : statusFor(item.progress) === "On track" ? "bg-success" : statusFor(item.progress) === "At risk" ? "bg-destructive" : "bg-warning"}`} style={{ width: `${timeframeObjectives.length ? 100 / timeframeObjectives.length : 0}%` }} />
            ))}
          </div>
          <p className="mt-1 text-right text-xs text-muted-foreground">{timeframeObjectives.length} objectives</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.entries(statusCounts) as [ObjectiveStatus, number][]).map(([status, count]) => (
              <span key={status} className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs">
                <span aria-hidden="true" className={`size-1.5 rounded-full ${status === "On track" ? "bg-success" : status === "Needs attention" ? "bg-warning" : status === "At risk" ? "bg-destructive" : "bg-muted-foreground"}`} />
                {status} · {count}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section aria-label={`${timeframe} objectives`} className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              aria-label="Select all objectives in timeframe"
              checked={allVisibleSelected}
              onChange={toggleSelectAll}
              className="size-4 accent-primary"
            />
            <ChevronDown aria-hidden="true" className="size-4" />
            <h2 className="text-sm font-semibold">{timeframe}</h2>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${averageProgress}%` }} />
            </div>
            <span className="text-xs tabular-nums">{averageProgress}%</span>
            <CircleHelp aria-label="Average progress across this timeframe" className="size-3.5 text-muted-foreground" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={publishObjectives}>
              {timeframeObjectives.length > 0 && timeframeObjectives.every((item) => item.published) ? "Published" : "Publish"}
            </Button>
            <Button variant="outline" size="sm" disabled={!timeframeObjectives.length} onClick={() => openProgressDialog(timeframeObjectives[0])}>
              Update progress
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Objective group options">
              <Ellipsis aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-primary"
              onClick={() => setExpanded(visibleObjectives.length === expanded.length ? [] : visibleObjectives.map((item) => item.id))}
            >
              <ChevronDown aria-hidden="true" className="size-3.5" />
              {visibleObjectives.length === expanded.length ? "Collapse all objectives" : "Expand all objectives"}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="sr-only">
              <tr>
                <th scope="col">Select</th>
                <th scope="col">Objective</th>
                <th scope="col">Type</th>
                <th scope="col">Due date</th>
                <th scope="col">Owner</th>
                <th scope="col">Progress</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleObjectives.map((objective) => {
                const isExpanded = expanded.includes(objective.id);
                const status = statusFor(objective.progress);
                return (
                  <tr key={objective.id} className="group border-b border-border last:border-b-0">
                    <td colSpan={7} className="p-0">
                      <div className="grid min-h-[58px] grid-cols-[32px_minmax(250px,1fr)_112px_132px_88px_172px_36px] items-center gap-2 px-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${objective.title}`}
                          checked={selected.includes(objective.id)}
                          onChange={() => toggleSelected(objective.id)}
                          className="size-4 justify-self-center accent-primary"
                        />
                        <div className="flex min-w-0 items-center gap-2">
                          <Button variant="ghost" size="icon-xs" aria-label={`${isExpanded ? "Collapse" : "Expand"} ${objective.title}`} onClick={() => toggleExpanded(objective.id)}>
                            {isExpanded ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                          </Button>
                          <Target aria-hidden="true" className="size-4 shrink-0 text-primary" />
                          <span className="truncate font-medium">{objective.title}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${STATUS_TONES[status]}`}>{objective.draft ? "Draft" : status}</span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><UserRound aria-hidden="true" className="size-3.5" />{objective.type}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays aria-hidden="true" className="size-3.5" />Due {formatDate(objective.dueDate)}</span>
                        <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold" aria-label={`Objective owner: ${objective.owner ?? "Me"}`}>{(objective.owner ?? "Me").slice(0, 2).toUpperCase()}</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            aria-label={`Progress for ${objective.title}`}
                            min={0}
                            max={100}
                            value={objective.progress}
                            onChange={(event) => {
                              const progress = Number(event.target.value);
                              setObjectives((current) => current.map((item) => item.id === objective.id ? { ...item, progress } : item));
                            }}
                            className="h-1.5 w-20 cursor-pointer accent-primary"
                          />
                          <span className="w-9 text-right text-xs font-semibold tabular-nums">{objective.progress}%</span>
                          <span className="text-[10px] text-muted-foreground">({objective.progress}%)</span>
                        </div>
                        <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${objective.title}`} onClick={() => toggleExpanded(objective.id)}>
                          <Ellipsis aria-hidden="true" />
                        </Button>
                      </div>
                      {isExpanded && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-14 py-3 text-xs">
                          <div>
                            <p className="text-muted-foreground">{objective.description || "No description provided."}</p>
                            {objective.successMetric && (
                              <p className="mt-2">
                                <span className="font-medium">Success metric:</span>{" "}
                                {objective.successMetric.metricName || objective.successMetric.progressType}
                                {" · "}{objective.successMetric.startValue} to {objective.successMetric.endValue}
                                {" · "}{objective.successMetric.direction.toLowerCase()}
                                {objective.successMetric.autoUpdate && objective.successMetric.dataSource ? ` · Auto-updated from ${objective.successMetric.dataSource}` : ""}
                              </p>
                            )}
                            {objective.keyResults && objective.keyResults.length > 0 && (
                              <ul className="mt-2 list-inside list-disc">
                                {objective.keyResults.map((result) => <li key={result}>{result}</li>)}
                              </ul>
                            )}
                            {objective.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{objective.tags.map((tag) => <span key={tag} className="rounded-full bg-secondary px-2 py-0.5">{tag}</span>)}</div>}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => openProgressDialog(objective)}>Update progress</Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setObjectives((current) => current.filter((item) => item.id !== objective.id));
                                setExpanded((current) => current.filter((id) => id !== objective.id));
                                setSelected((current) => current.filter((id) => id !== objective.id));
                              }}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visibleObjectives.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="font-medium">No objectives found</p>
                    <p className="mt-1 text-sm text-muted-foreground">Try changing your filters or add an objective.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground">
          <Button variant="ghost" size="sm" className="text-primary" onClick={openAddDrawer}>
            <Plus aria-hidden="true" />
            Add objective
          </Button>
          <p>{visibleObjectives.length ? `1 to ${visibleObjectives.length} of ${visibleObjectives.length}` : "0 objectives"}</p>
        </div>
      </section>

      <div className="sr-only" aria-live="polite">
        {selected.length ? `${selected.length} objectives selected` : ""}
      </div>
      <SideDrawer
        open={addOpen}
        title={<><Target aria-hidden="true" className="size-5" />Add Objective</>}
        onClose={closeAddDrawer}
        maxWidthClass="data-[side=right]:sm:max-w-[920px]"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => createObjective(true)}>Save as draft</Button>
            <div className="ml-auto flex items-center gap-2">
              {addStep === 2 && (
                <Button type="button" variant="outline" onClick={() => { setAddStep(1); setAddError(null); }}>
                  <ChevronLeft aria-hidden="true" />
                  Back
                </Button>
              )}
              {addStep === 1 ? (
                <Button type="button" onClick={goToMeasurement}>
                  Next
                  <ChevronRight aria-hidden="true" />
                </Button>
              ) : (
                <Button type="button" onClick={() => createObjective(false)}>Add</Button>
              )}
            </div>
          </>
        }
      >
        <div className="-mx-6 -my-5 flex min-h-[calc(100vh-7.5rem)] flex-1">
          <nav aria-label="Objective creation steps" className="hidden w-64 shrink-0 border-r border-border bg-muted/30 p-5 md:block">
            {[{ step: 1, label: "Objective details" }, { step: 2, label: "Success measurement" }].map(({ step, label }) => (
              <button
                key={step}
                type="button"
                aria-current={addStep === step ? "step" : undefined}
                onClick={() => { setAddStep(step); setAddError(null); }}
                className={`mb-2 flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm ${addStep === step ? "bg-primary/15 font-semibold text-foreground" : "text-muted-foreground hover:bg-muted"}`}
              >
                <span aria-hidden="true" className={`flex size-5 items-center justify-center rounded-full border text-xs ${addStep === step ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>
                  {step === 1 && addStep === 2 && newTitle.trim() ? <Check aria-hidden="true" className="size-3.5" /> : step}
                </span>
                {label}
                {step === 1 && !newTitle.trim() && addStep === 2 && <CircleAlert aria-hidden="true" className="ml-auto size-4 text-destructive" />}
              </button>
            ))}
          </nav>

          <form
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              if (addStep === 1) goToMeasurement();
              else createObjective(false);
            }}
            className="min-w-0 flex-1 px-5 py-5 md:px-8"
          >
            <div className="mb-6">
              <h2 className="text-base font-semibold">{addStep === 1 ? "Objective details" : "Success metric"}</h2>
            </div>

            {addStep === 1 ? (
              <div className="max-w-3xl space-y-5">
                <label className="block space-y-2 text-sm">
                  <span className="font-medium">What do you want to achieve?</span>
                  <input
                    autoFocus
                    aria-label="Objective name"
                    maxLength={120}
                    value={newTitle}
                    onChange={(event) => { setNewTitle(event.target.value); setAddError(null); }}
                    placeholder="Eg: Improve customer satisfaction"
                    className="h-11 w-full rounded-md border border-input bg-background px-3"
                  />
                </label>
                <div>
                  <button type="button" onClick={() => setShowDescription((value) => !value)} className="text-sm text-primary hover:underline">
                    <Plus aria-hidden="true" className="mr-1 inline size-4" />
                    {showDescription ? "Hide description" : "Add description"}
                    {!showDescription && <span className="text-muted-foreground"> (Optional)</span>}
                  </button>
                  {showDescription && (
                    <textarea
                      aria-label="Objective description"
                      value={newDescription}
                      onChange={(event) => setNewDescription(event.target.value)}
                      rows={3}
                      placeholder="Describe the objective"
                      className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2"
                    />
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-2 text-sm">
                    <span className="font-medium">Type</span>
                    <select aria-label="Objective type" value={newType} onChange={(event) => setNewType(event.target.value as Objective["type"])} className="w-full">
                      <option>Individual</option><option>Team</option><option>Department</option>
                    </select>
                  </label>
                  <label className="block space-y-2 text-sm">
                    <span className="font-medium">Owner</span>
                    <input aria-label="Objective owner" value={newOwner} onChange={(event) => setNewOwner(event.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3" />
                  </label>
                  <label className="block space-y-2 text-sm">
                    <span className="font-medium">Timeframe</span>
                    <select
                      aria-label="Objective timeframe"
                      value={newTimeframe}
                      onChange={(event) => {
                        const selectedTimeframe = TIMEFRAMES.find((item) => item.value === event.target.value);
                        if (!selectedTimeframe) return;
                        setNewTimeframe(selectedTimeframe.value);
                        setNewStartDate(selectedTimeframe.start);
                        setNewDueDate(selectedTimeframe.end);
                      }}
                      className="w-full"
                    >
                      {TIMEFRAMES.map((item) => <option key={item.value} value={item.value}>{item.value}</option>)}
                    </select>
                  </label>
                  <fieldset className="space-y-2 text-sm">
                    <legend className="font-medium">Start and end date</legend>
                    <div className="flex items-center gap-2">
                      <input aria-label="Start date" type="date" value={newStartDate} onChange={(event) => setNewStartDate(event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2" />
                      <span aria-hidden="true" className="text-muted-foreground">–</span>
                      <input aria-label="End date" type="date" value={newDueDate} onChange={(event) => setNewDueDate(event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2" />
                    </div>
                  </fieldset>
                </div>
                <div>
                  <button type="button" onClick={() => setShowTags((value) => !value)} className="text-sm text-primary hover:underline">
                    <ChevronRight aria-hidden="true" className={`mr-1 inline size-4 transition-transform ${showTags ? "rotate-90" : ""}`} />
                    {showTags ? "Hide tags" : "Show tags"}
                  </button>
                  {showTags && (
                    <input
                      aria-label="Objective tags"
                      value={newTags}
                      onChange={(event) => setNewTags(event.target.value)}
                      placeholder="Separate tags with commas"
                      className="mt-2 h-9 w-full rounded-md border border-input bg-background px-3"
                    />
                  )}
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={includeInReviews} onChange={(event) => setIncludeInReviews(event.target.checked)} className="size-4 accent-primary" />
                  Include this objective in performance reviews
                </label>
              </div>
            ) : (
              <div className="max-w-3xl space-y-5">
                <section aria-labelledby="success-metric-heading" className="rounded-md border border-border p-4">
                  <h3 id="success-metric-heading" className="mb-4 text-sm font-semibold">Success metric</h3>
                  <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <label className="block space-y-2 text-sm">
                      <span className="font-medium">Progress type</span>
                      <select aria-label="Progress type" value={newProgressType} onChange={(event) => { setNewProgressType(event.target.value as ProgressType); setAddError(null); }} className="w-full">
                        <option>Percentage</option>
                        <option>Number</option>
                        <option>Currency</option>
                      </select>
                    </label>
                    <fieldset className="space-y-2 text-sm">
                      <legend className="font-medium">Start and end value</legend>
                      <div className="flex items-center gap-2">
                        <input aria-label="Start value" type="number" step="any" value={newStartValue} onChange={(event) => { setNewStartValue(event.target.value); setAddError(null); }} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3" />
                        <span className="rounded bg-secondary px-2 py-1 text-xs text-muted-foreground">To</span>
                        <input aria-label="End value" type="number" step="any" value={newEndValue} onChange={(event) => { setNewEndValue(event.target.value); setAddError(null); }} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3" />
                      </div>
                    </fieldset>
                    <label className="block space-y-2 text-sm">
                      <span className="font-medium">Progress direction</span>
                      <select aria-label="Progress direction" value={newProgressDirection} onChange={(event) => { setNewProgressDirection(event.target.value as ProgressDirection); setAddError(null); }} className="w-full">
                        <option>Increase from</option>
                        <option>Decrease from</option>
                      </select>
                    </label>
                    <label className="block space-y-2 text-sm">
                      <span className="font-medium">Metric name <span className="font-normal text-muted-foreground">(Optional)</span></span>
                      <select aria-label="Metric name" value={newMetricName} onChange={(event) => { setNewMetricName(event.target.value); setAddError(null); }} className="w-full">
                        <option value="">Select a metric</option>
                        <option>Customer satisfaction</option>
                        <option>Revenue</option>
                        <option>Projects completed</option>
                        <option>Utilization</option>
                        <option>Learning hours</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-sm sm:col-span-2">
                      <input type="checkbox" checked={autoUpdate} onChange={(event) => { setAutoUpdate(event.target.checked); setAddError(null); }} className="size-4 accent-primary" />
                      Auto-update progress from a data source
                    </label>
                    <label className="block space-y-2 text-sm sm:col-span-2">
                      <span className="sr-only">Data source</span>
                      <select aria-label="Data source" value={dataSource} onChange={(event) => { setDataSource(event.target.value); setAddError(null); }} disabled={!autoUpdate} className="w-full sm:max-w-xs">
                        <option value="">Select an option</option>
                        <option>Jira</option>
                        <option>Salesforce</option>
                        <option>GitHub</option>
                      </select>
                    </label>
                  </div>
                </section>
                {keyResults.length > 0 && (
                  <section aria-label="Key results" className="space-y-3">
                    {keyResults.map((result, index) => (
                      <div key={index} className="flex items-end gap-2">
                        <label className="block flex-1 space-y-2 text-sm">
                          <span className="font-medium">Key result {index + 1}</span>
                          <input
                            aria-label={`Key result ${index + 1}`}
                            value={result}
                            onChange={(event) => { setKeyResults((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item)); setAddError(null); }}
                            placeholder="Enter a measurable result"
                            className="h-9 w-full rounded-md border border-input bg-background px-3"
                          />
                        </label>
                        <Button type="button" variant="outline" size="sm" onClick={() => setKeyResults((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </section>
                )}
                <Button type="button" variant="outline" onClick={addKeyResult}>
                  <Plus aria-hidden="true" />
                  Add key result
                </Button>
              </div>
            )}
            {addError && <p role="alert" className="mt-5 text-sm text-destructive">{addError}</p>}
          </form>
        </div>
      </SideDrawer>

      <Dialog open={progressId !== null} onOpenChange={(open) => { if (!open) setProgressId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update progress</DialogTitle>
            <DialogDescription>{progressObjective?.title}</DialogDescription>
          </DialogHeader>
          <label className="block space-y-3 text-sm">
            <span className="flex items-center justify-between"><span>Progress</span><strong>{progressValue}%</strong></span>
            <input
              type="range"
              aria-label="Objective progress"
              min={0}
              max={100}
              step={5}
              value={progressValue}
              onChange={(event) => setProgressValue(Number(event.target.value))}
              className="w-full accent-primary"
            />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProgressId(null)}>Cancel</Button>
            <Button onClick={saveProgress}>Save progress</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
