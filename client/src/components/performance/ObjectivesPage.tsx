"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  FilterX,
  Info,
  ListChecks,
  MapPin,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { formatUserDate } from "@/lib/user-preferences";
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
  useAddGoalKeyResult,
  useDeleteGoalKeyResult,
  useDeleteGoal,
  useMyGoals,
  useGoals,
  useUpdateGoal,
  useUpdateGoalKeyResult,
  useUpdateGoalProgress,
} from "@/hooks/performance/usePerformance";
import { PerformanceEmpty, PerformanceError, PerformanceLoading } from "./PerformancePageStates";
import SubObjectiveProgressSlider from "./SubObjectiveProgressSlider";
import AddTaskDrawer from "./AddTaskDrawer";
import { useMe } from "@/hooks/auth/useMe";
import { useDirectReports } from "@/hooks/directory/useDirectory";

type Goal = MyPerformanceGoalsQuery["myGoals"][number];
type StatusLabel = "On track" | "Needs attention" | "At risk" | "Closed" | "Cancelled" | "Not started";
type GoalTypeFilter = "All types" | "Individual" | "Organization";

const OBJECTIVE_ROW_COLUMNS = "grid-cols-[minmax(240px,1fr)_112px_180px_140px_180px_32px]";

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
  const timestamp = /^\d{10,13}$/.test(value)
    ? Number(value) * (value.length === 10 ? 1000 : 1)
    : Number.NaN;
  const date = Number.isFinite(timestamp)
    ? new Date(timestamp).toISOString().slice(0, 10)
    : value.slice(0, 10);
  const parsedDate = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(parsedDate.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(
    parsedDate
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

function goalScopeLabel(scope: GoalScope) {
  return scope === "ORGANIZATION" ? "Organization" : "Individual";
}

function progressChartPoints(goal: Goal) {
  const values = goal.history.map((entry) => entry.progress);
  if (!values.length || values[values.length - 1] !== goal.progress) values.push(goal.progress);
  const left = 48;
  const right = 590;
  const top = 20;
  const bottom = 184;
  return values.map((value, index) => ({
    x: values.length === 1 ? right : left + (index / (values.length - 1)) * (right - left),
    y: bottom - (value / 100) * (bottom - top),
  }));
}

export default function ObjectivesPage({ assignmentMode = false }: { assignmentMode?: boolean }) {
  const meQuery = useMe();
  const myGoalsQuery = useMyGoals();
  const [assignedEmployeeId, setAssignedEmployeeId] = useState("");
  const directReportsQuery = useDirectReports({ page: 1, pageSize: 100 }, assignmentMode);
  const assignedGoalsQuery = useGoals(
    assignedEmployeeId || undefined,
    !assignmentMode || Boolean(assignedEmployeeId),
    !assignmentMode,
  );
  const goalsQuery = assignmentMode ? assignedGoalsQuery : myGoalsQuery;
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const updateGoalKeyResult = useUpdateGoalKeyResult();
  const deleteGoalKeyResult = useDeleteGoalKeyResult();
  const deleteGoal = useDeleteGoal();
  const updateProgress = useUpdateGoalProgress();
  const goals = useMemo(() => goalsQuery.data ?? [], [goalsQuery.data]);
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<{ goalId: string; keyResultId: string } | null>(null);
  const [subTopicTab, setSubTopicTab] = useState<"Progress" | "Activity">("Progress");
  const [activityNote, setActivityNote] = useState("");
  const [openSubTopicMenuId, setOpenSubTopicMenuId] = useState<string | null>(null);
  const [editingSubTopicId, setEditingSubTopicId] = useState<{ goalId: string; keyResultId: string } | null>(null);
  const [deleteSubTopicTarget, setDeleteSubTopicTarget] = useState<{ goalId: string; keyResultId: string; name: string } | null>(null);
  const selectedSubTopic = useMemo(() => {
    if (!selectedSubTopicId) return null;
    const goal = goals.find((item) => item.id === selectedSubTopicId.goalId);
    const result = goal?.keyResults.find((item) => item.id === selectedSubTopicId.keyResultId);
    return goal && result ? { goal, result } : null;
  }, [goals, selectedSubTopicId]);
  const editingSubTopic = useMemo(() => {
    if (!editingSubTopicId) return null;
    const goal = goals.find((item) => item.id === editingSubTopicId.goalId);
    const result = goal?.keyResults.find((item) => item.id === editingSubTopicId.keyResultId);
    return goal && result ? { goal, result } : null;
  }, [goals, editingSubTopicId]);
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
  const [openGoalMenuId, setOpenGoalMenuId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addStep, setAddStep] = useState(1);
  const [addError, setAddError] = useState<string | null>(null);
  const [addedKeyResultLabel, setAddedKeyResultLabel] = useState<"Sub-objective" | "Key result" | null>(null);
  const [progressGoal, setProgressGoal] = useState<Goal | null>(null);
  const [progressValue, setProgressValue] = useState(0);
  const [progressComment, setProgressComment] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [taskParent, setTaskParent] = useState<Goal | null>(null);
  const [taskItemLabel, setTaskItemLabel] = useState<"Task" | "Sub-objective">("Task");
  const addGoalKeyResult = useAddGoalKeyResult();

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
    if (assignmentMode) {
      const selectedEmployee = directReportsQuery.data?.items.find((employee) => employee.id === assignedEmployeeId);
      return selectedEmployee?.fullName ?? "Select an employee";
    }
    if (editingSubTopic) {
      return editingSubTopic.result.details.employee
        ? `${editingSubTopic.result.details.employee.firstName} ${editingSubTopic.result.details.employee.lastName}`.trim()
        : "Organization";
    }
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
  }, [assignmentMode, assignedEmployeeId, directReportsQuery.data, editingGoal, editingSubTopic, goals, meQuery.data]);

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

  const resetForm = (quarter = CURRENT_QUARTER) => {
    const dates = quarterRange(quarter);
    setTitle("");
    setDescription("");
    setObjectiveTimeframe(quarter);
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
    setAddedKeyResultLabel(null);
    setAddStep(1);
  };

  const openAddDrawer = (quarter?: string) => {
    resetForm(quarter ?? selectedTimeframes[0] ?? CURRENT_QUARTER);
    setAddOpen(true);
  };

  const closeAddDrawer = () => {
    setAddOpen(false);
    setEditingGoal(null);
    setEditingSubTopicId(null);
    resetForm();
  };

  const openProgressDialog = (goal: Goal) => {
    setSelectedSubTopicId(null);
    setProgressGoal(goal);
    setProgressValue(goal.progress);
    setProgressComment("");
  };

  const openEditDrawer = (goal: Goal, addItemLabel?: "Sub-objective" | "Key result") => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description ?? "");
    setScope(goal.scope);
    setPriority(goal.priority);
    setObjectiveTimeframe(getQuarterLabel(goal.startsAt));
    setStartDate(goal.startsAt.slice(0, 10));
    setDueDate(goal.dueAt.slice(0, 10));
    setProgressType(goal.successMetric?.progressType ?? "PERCENTAGE");
    setStartValue(String(goal.successMetric?.startValue ?? 0));
    setEndValue(String(goal.successMetric?.endValue ?? 100));
    setDirection(goal.successMetric?.direction ?? "INCREASE_FROM");
    setMetricName(goal.successMetric?.metricName ?? "");
    setAutoUpdate(goal.successMetric?.autoUpdate ?? false);
    setDataSource(goal.successMetric?.dataSource ?? "");
    setKeyResults([
      ...goal.keyResults.map((result) => result.name),
      ...(addItemLabel ? [""] : []),
    ]);
    setAddedKeyResultLabel(addItemLabel ?? null);
    setShowDescription(Boolean(goal.description));
    setShowTags(false);
    setIncludeInReviews(true);
    setAddStep(addItemLabel ? 2 : 1);
    setAddError(null);
    setAddOpen(true);
  };

  const addChildItem = (goal: Goal, label: "Sub-objective" | "Key result") => {
    setOpenGoalMenuId(null);
    openEditDrawer(goal, label);
  };

  const openAddTask = (goal: Goal, itemLabel: "Task" | "Sub-objective" = "Task") => {
    setOpenGoalMenuId(null);
    setTaskItemLabel(itemLabel);
    setTaskParent(goal);
  };

  const saveTask = async (
    goalId: string,
    input: Parameters<typeof addGoalKeyResult.mutateAsync>[0]["input"],
  ) => {
    const parent = taskParent;
    try {
      await addGoalKeyResult.mutateAsync({ goalId, input });
      const needsManagerApproval = meQuery.data?.role === "EMPLOYEE" &&
        parent &&
        parent.approvalStatus !== "PENDING" &&
        parent.approvalStatus !== "REJECTED";
      toast.success(
        needsManagerApproval
          ? `${taskItemLabel} sent to your manager for approval.`
          : parent?.approvalStatus === "PENDING"
            ? `${taskItemLabel} added. It will be included when your objective is approved.`
            : `${taskItemLabel} added.`,
      );
      setTaskParent(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add task.");
    }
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
    if (assignmentMode && !assignedEmployeeId) {
      setAddError("Select an employee to assign this objective to.");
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
      if (editingSubTopic) {
        await updateGoalKeyResult.mutateAsync({
          goalId: editingSubTopic.goal.id,
          keyResultId: editingSubTopic.result.id,
          input: {
            name: title.trim(),
            description: description.trim() || null,
            scope,
            priority,
            startsAt: startDate,
            dueAt: dueDate,
            successMetric: {
              progressType,
              startValue: start,
              endValue: end,
              direction,
              metricName: metricName.trim() || null,
              autoUpdate,
              dataSource: autoUpdate ? dataSource || null : null,
            },
          },
        });
        toast.success(
          meQuery.data?.role === "EMPLOYEE" && editingSubTopic.goal.approvalStatus !== "PENDING" && editingSubTopic.goal.approvalStatus !== "REJECTED"
            ? "Sub-objective changes sent to your manager for approval."
            : "Sub-objective updated.",
        );
      } else if (editingGoal) {
        await updateGoal.mutateAsync({ id: editingGoal.id, input });
        if (addedKeyResultLabel) {
          setExpanded((current) => current.includes(editingGoal.id) ? current : [...current, editingGoal.id]);
        }
        toast.success(
          meQuery.data?.role === "EMPLOYEE" && editingGoal.approvalStatus !== "PENDING" && editingGoal.approvalStatus !== "REJECTED"
            ? "Objective changes sent to your manager for approval."
            : "Objective updated.",
        );
      } else {
        await createGoal.mutateAsync({
          input: {
            ...input,
            ...(assignmentMode ? { employeeId: assignedEmployeeId } : {}),
            scope,
          },
        });
        toast.success(assignmentMode ? "Objective assigned." : "Objective added and sent for manager approval.");
      }
      closeAddDrawer();
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : editingSubTopic ? "Unable to update sub-objective." : `Unable to ${editingGoal ? "update" : "add"} objective.`;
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

  const closeObjective = async (goal: Goal) => {
    setOpenGoalMenuId(null);
    try {
      await updateGoal.mutateAsync({ id: goal.id, input: { status: "COMPLETED" } });
      toast.success("Objective closed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to close objective.");
    }
  };

  const saveSubTopicNote = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!selectedSubTopic) return;
    const comment = activityNote.trim();
    if (!comment) return;
    try {
      await updateProgress.mutateAsync({
        id: selectedSubTopic.goal.id,
        progress: selectedSubTopic.goal.progress,
        comment,
      });
      setActivityNote("");
      toast.success("Activity note added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add activity note.");
    }
  };

  const openSubTopicEdit = (goal: Goal, result: Goal["keyResults"][number]) => {
    setOpenSubTopicMenuId(null);
    setEditingSubTopicId({ goalId: goal.id, keyResultId: result.id });
    setEditingGoal(goal);
    setTitle(result.name);
    setDescription(result.details.description ?? "");
    setScope(result.details.scope);
    setPriority(result.details.priority);
    setObjectiveTimeframe(getQuarterLabel(result.details.startsAt));
    setStartDate(result.details.startsAt.slice(0, 10));
    setDueDate(result.details.dueAt.slice(0, 10));
    setProgressType(result.details.successMetric?.progressType ?? "PERCENTAGE");
    setStartValue(String(result.details.successMetric?.startValue ?? 0));
    setEndValue(String(result.details.successMetric?.endValue ?? 100));
    setDirection(result.details.successMetric?.direction ?? "INCREASE_FROM");
    setMetricName(result.details.successMetric?.metricName ?? "");
    setAutoUpdate(result.details.successMetric?.autoUpdate ?? false);
    setDataSource(result.details.successMetric?.dataSource ?? "");
    setKeyResults([]);
    setAddedKeyResultLabel(null);
    setShowDescription(Boolean(result.details.description));
    setShowTags(false);
    setIncludeInReviews(true);
    setAddStep(1);
    setAddError(null);
    setAddOpen(true);
  };

  const closeSubTopic = async (goal: Goal, result: Goal["keyResults"][number]) => {
    setOpenSubTopicMenuId(null);
    try {
      await updateGoalKeyResult.mutateAsync({
        goalId: goal.id,
        keyResultId: result.id,
        input: { completed: true },
      });
      toast.success("Sub-objective closed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to close sub-objective.");
    }
  };

  const saveSubTopicProgress = async (
    goal: Goal,
    result: Goal["keyResults"][number],
    progress: number,
    comment?: string,
  ) => {
    try {
      await updateGoalKeyResult.mutateAsync({
        goalId: goal.id,
        keyResultId: result.id,
        input: { progress, ...(comment ? { comment } : {}) },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update sub-objective progress.");
      throw error;
    }
  };

  const confirmDeleteSubTopic = async () => {
    if (!deleteSubTopicTarget) return;
    try {
      await deleteGoalKeyResult.mutateAsync({
        goalId: deleteSubTopicTarget.goalId,
        keyResultId: deleteSubTopicTarget.keyResultId,
      });
      if (selectedSubTopicId?.keyResultId === deleteSubTopicTarget.keyResultId) setSelectedSubTopicId(null);
      setDeleteSubTopicTarget(null);
      toast.success(meQuery.data?.role === "EMPLOYEE"
        ? "Sub-objective removal request sent to your manager."
        : "Sub-objective deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete sub-objective.");
    }
  };

  const cloneObjective = async (goal: Goal) => {
    setOpenGoalMenuId(null);
    const dates = goal.dueAt.slice(0, 10) < new Date().toISOString().slice(0, 10)
      ? quarterRange(CURRENT_QUARTER)
      : { start: goal.startsAt.slice(0, 10), end: goal.dueAt.slice(0, 10) };
    const quarter = getQuarterLabel(dates.start);
    try {
      await createGoal.mutateAsync({
        input: {
          title: `${goal.title.slice(0, 153)} (copy)`,
          target: goal.target,
          description: goal.description ?? undefined,
          priority: goal.priority,
          startsAt: dates.start,
          dueAt: dates.end,
          scope: goal.scope === "ORGANIZATION" ? "INDIVIDUAL" : goal.scope,
          successMetric: goal.successMetric
            ? {
                progressType: goal.successMetric.progressType,
                startValue: goal.successMetric.startValue,
                endValue: goal.successMetric.endValue,
                direction: goal.successMetric.direction,
                metricName: goal.successMetric.metricName,
                autoUpdate: goal.successMetric.autoUpdate,
                dataSource: goal.successMetric.dataSource,
              }
            : undefined,
          keyResults: goal.keyResults.map((result) => result.name),
        },
      });
      setSelectedTimeframes([quarter]);
      setTimeframeCategory(quarter === CURRENT_QUARTER ? "Active" : "Selected");
      setExpandedTimeframes([quarter]);
      toast.success("Objective cloned.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to clone objective.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteGoal.mutateAsync({ id: deleteTarget.id });
      toast.success(meQuery.data?.role === "EMPLOYEE"
        ? "Objective removal request sent to your manager."
        : "Objective deleted.");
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

  if (assignmentMode && directReportsQuery.isLoading) return <PerformanceLoading label="Loading direct reports" />;
  if (assignmentMode && directReportsQuery.error) {
    return <PerformanceError message={directReportsQuery.error.message} onRetry={() => void directReportsQuery.refetch()} />;
  }
  if (assignmentMode && meQuery.data?.role !== "MANAGER") {
    return <PerformanceError message="Only managers can assign objectives to employees." />;
  }
  if ((assignmentMode && assignedEmployeeId && goalsQuery.isLoading) || (!assignmentMode && goalsQuery.isLoading)) {
    return <PerformanceLoading label="Loading objectives" />;
  }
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
          <h1 className="text-xl font-semibold tracking-tight">{assignmentMode ? "Assign Objectives" : "My Objectives"}</h1>
          {assignmentMode && (
            <label className="flex items-center gap-2 text-sm">
              <span className="font-medium">Employee</span>
              <select
                aria-label="Assign objectives to"
                value={assignedEmployeeId}
                onChange={(event) => setAssignedEmployeeId(event.target.value)}
                className="h-10 min-w-56 rounded-md border border-input bg-card px-3"
              >
                <option value="">Select a direct report</option>
                {directReportsQuery.data?.items.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.fullName}</option>
                ))}
              </select>
            </label>
          )}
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
        <div className="flex items-center gap-2">
          {!assignmentMode && meQuery.data?.role === "MANAGER" && (
            <Button asChild type="button" variant="outline">
              <Link href="/performance/objectives/assign">Assign objective</Link>
            </Button>
          )}
          {assignmentMode && (
            <Button asChild type="button" variant="ghost">
              <Link href="/me/performance/objectives">Back to My Objectives</Link>
            </Button>
          )}
          <Button onClick={() => openAddDrawer()} disabled={assignmentMode && !assignedEmployeeId} className="gap-1.5">
            <Plus aria-hidden="true" />
            {assignmentMode ? "Assign objective" : "Add objective"}
            <ChevronDown aria-hidden="true" className="ml-1 size-4" />
          </Button>
        </div>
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
                <div className="overflow-visible rounded-md border border-border bg-card">
                  {quarterVisibleGoals.length > 0 ? (
                    <ul className="divide-y divide-border">
                      {quarterVisibleGoals.map((goal) => {
                        const isExpanded = expanded.includes(goal.id);
                        const status = goalStatus(goal);
                        return (
                          <li key={goal.id}>
                            <div className={`grid min-h-[58px] ${OBJECTIVE_ROW_COLUMNS} items-center gap-3 px-4 py-2`}>
                              <div className="flex min-w-0 items-center gap-2">
                                <Button variant="ghost" size="icon-xs" aria-label={`${isExpanded ? "Collapse" : "Expand"} ${goal.title}`} onClick={() => setExpanded((current) => isExpanded ? current.filter((id) => id !== goal.id) : [...current, goal.id])}>
                                  {isExpanded ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                                </Button>
                                <Target aria-hidden="true" className="size-4 shrink-0 text-primary" />
                                <span className="truncate font-medium">{goal.title}</span>
                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${STATUS_TONES[status]}`}>{status}</span>
                                {goal.approvalStatus === "PENDING" && <span className="shrink-0 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">Pending approval</span>}
                                {goal.approvalStatus === "REJECTED" && <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] text-destructive">Rejected</span>}
                                {goal.changeRequestPending && <span className="shrink-0 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">Change pending RM approval</span>}
                                {goal.deletionRequested && <span className="shrink-0 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">Removal pending RM approval</span>}
                                <Button type="button" variant="ghost" size="icon-xs" aria-label={`Add sub-objective to ${goal.title}`} title="Add sub-objective" disabled={goal.changeRequestPending || goal.deletionRequested} onClick={() => openAddTask(goal, "Sub-objective")}>
                                  <Plus aria-hidden="true" />
                                </Button>
                              </div>
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><UserRound aria-hidden="true" className="size-3.5" />{goalScopeLabel(goal.scope)}</span>
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays aria-hidden="true" className="size-3.5" />Due {formatDate(goal.dueAt)}</span>
                              <span className="text-xs text-muted-foreground">{goal.employee ? `${goal.employee.firstName} ${goal.employee.lastName}` : "Organization"}</span>
                              <div className="flex justify-center">
                                <button
                                  type="button"
                                  aria-label={goal.keyResults.length > 0 ? `Progress from sub-objectives for ${goal.title}: ${goal.progress}%` : `Update progress for ${goal.title}`}
                                  onClick={() => openProgressDialog(goal)}
                                  disabled={goal.status === "COMPLETED" || goal.status === "CANCELLED" || goal.keyResults.length > 0 || goal.approvalStatus === "PENDING" || goal.approvalStatus === "REJECTED"}
                                  title={goal.keyResults.length > 0 ? "Progress is calculated from sub-objective progress" : undefined}
                                  className="flex flex-col items-center gap-1 disabled:opacity-50"
                                >
                                  <span className="flex items-center gap-2">
                                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${goal.progress}%` }} /></span>
                                    <span className="w-9 text-right text-xs font-semibold tabular-nums">{goal.progress}%</span>
                                  </span>
                                </button>
                              </div>
                              <div className="relative flex justify-end">
                                <Button type="button" variant="ghost" size="icon-xs" aria-label={`Actions for ${goal.title}`} aria-haspopup="menu" aria-expanded={openGoalMenuId === goal.id} onClick={() => setOpenGoalMenuId((current) => current === goal.id ? null : goal.id)}>
                                  <MoreVertical aria-hidden="true" />
                                </Button>
                                {openGoalMenuId === goal.id && (
                                  <div role="menu" aria-label={`${goal.title} actions`} className="absolute right-0 top-full z-30 mt-1 w-44 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg">
                                    <button type="button" role="menuitem" disabled={goal.changeRequestPending || goal.deletionRequested} onClick={() => addChildItem(goal, "Key result")} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"><ListChecks aria-hidden="true" className="size-4" />Add key result</button>
                                    <button type="button" role="menuitem" disabled={goal.changeRequestPending || goal.deletionRequested} onClick={() => openAddTask(goal)} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"><ClipboardList aria-hidden="true" className="size-4" />Add task</button>
                                    <button type="button" role="menuitem" disabled={goal.status === "COMPLETED" || goal.status === "CANCELLED"} onClick={() => void closeObjective(goal)} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"><CheckCircle2 aria-hidden="true" className="size-4" />Close</button>
                                    <button type="button" role="menuitem" onClick={() => void cloneObjective(goal)} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent"><Copy aria-hidden="true" className="size-4" />Clone</button>
                                    <button type="button" role="menuitem" disabled={goal.changeRequestPending || goal.deletionRequested} onClick={() => { setOpenGoalMenuId(null); openEditDrawer(goal); }} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"><Pencil aria-hidden="true" className="size-4" />Edit</button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      disabled={goal.deletionRequested || goal.approvalStatus === "PENDING" || goal.approvalStatus === "REJECTED"}
                                      title={goal.approvalStatus === "PENDING" || goal.approvalStatus === "REJECTED" ? "Available after manager approval" : undefined}
                                      onClick={() => { setOpenGoalMenuId(null); setDeleteTarget(goal); }}
                                      className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-destructive hover:bg-accent disabled:opacity-50"
                                    >
                                      <Trash2 aria-hidden="true" className="size-4" />Request deletion
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                            {isExpanded && goal.keyResults.length > 0 && (
                              <ul aria-label={`${goal.title} sub-objectives`}>
                                {goal.keyResults.map((result) => (
                                  <li key={result.id} className={`grid min-h-14 ${OBJECTIVE_ROW_COLUMNS} items-center gap-3 border-t border-border px-4 py-2 text-sm`}>
                                    <button
                                      type="button"
                                      aria-label={`Open subtopic ${result.name}`}
                                      onClick={() => {
                                        setSelectedSubTopicId({ goalId: goal.id, keyResultId: result.id });
                                        setSubTopicTab("Progress");
                                        setActivityNote("");
                                      }}
                                      className="flex min-w-0 items-center gap-3 pl-8 text-left hover:text-primary"
                                    >
                                      <ListChecks aria-hidden="true" className="size-4 shrink-0 text-primary" />
                                      <span className={`truncate ${result.completed ? "text-muted-foreground line-through" : ""}`}>{result.name}</span>
                                      {result.details.deletionRequested && <span className="shrink-0 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">Removal pending RM approval</span>}
                                    </button>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><UserRound aria-hidden="true" className="size-3.5" />{goalScopeLabel(result.details.scope)}</span>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays aria-hidden="true" className="size-3.5" />Due {formatDate(result.details.dueAt)}</span>
                                    <span className="text-xs text-muted-foreground">{result.details.employee ? `${result.details.employee.firstName} ${result.details.employee.lastName}` : "Organization"}</span>
                                    <div className="flex justify-center">
                                      <SubObjectiveProgressSlider
                                        name={result.name}
                                        progress={result.details.progress}
                                        target={result.details.successMetric?.endValue ?? 100}
                                        disabled={result.details.deletionRequested || goal.status === "CANCELLED"}
                                        onSave={(progress, comment) => saveSubTopicProgress(goal, result, progress, comment)}
                                      />
                                    </div>
                                    <div className="relative flex justify-end">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-label={`Actions for sub-objective ${result.name}`}
                                        aria-haspopup="menu"
                                        aria-expanded={openSubTopicMenuId === result.id}
                                        onClick={() => setOpenSubTopicMenuId((current) => current === result.id ? null : result.id)}
                                      >
                                        <MoreVertical aria-hidden="true" />
                                      </Button>
                                      {openSubTopicMenuId === result.id && (
                                        <div role="menu" aria-label={`Sub-objective ${result.name} actions`} className="absolute right-0 top-full z-30 mt-1 w-36 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg">
                                          <button type="button" role="menuitem" disabled={goal.changeRequestPending || goal.deletionRequested || result.details.deletionRequested} onClick={() => openSubTopicEdit(goal, result)} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"><Pencil aria-hidden="true" className="size-4" />Edit</button>
                                          <button type="button" role="menuitem" disabled={result.completed} onClick={() => void closeSubTopic(goal, result)} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"><CheckCircle2 aria-hidden="true" className="size-4" />Close</button>
                                          <button type="button" role="menuitem" disabled={result.details.deletionRequested} onClick={() => { setOpenSubTopicMenuId(null); setDeleteSubTopicTarget({ goalId: goal.id, keyResultId: result.id, name: result.name }); }} className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-destructive hover:bg-accent disabled:opacity-50"><Trash2 aria-hidden="true" className="size-4" />Request deletion</button>
                                        </div>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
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
                      <Button type="button" size="sm" variant="outline" onClick={() => openAddDrawer(quarter)}><Plus aria-hidden="true" />Add Objectives</Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {taskParent && (
        <AddTaskDrawer
          parent={taskParent}
          itemLabel={taskItemLabel}
          ownerName={taskParent.employee
            ? `${taskParent.employee.firstName} ${taskParent.employee.lastName}`.trim()
            : "Organization"}
          open
          isSaving={addGoalKeyResult.isPending}
          onClose={() => setTaskParent(null)}
          onSave={saveTask}
        />
      )}

      <SideDrawer
        open={addOpen}
        title={<><Target aria-hidden="true" className="size-5" />{editingSubTopic || editingGoal ? "Edit Objective" : "Add Objective"}</>}
        onClose={closeAddDrawer}
        maxWidthClass="data-[side=right]:sm:max-w-[920px]"
        footer={
          <>
            <div className="ml-auto flex items-center gap-2">
              {addStep === 2 && <Button type="button" variant="outline" onClick={() => { setAddStep(1); setAddError(null); }}><ChevronLeft aria-hidden="true" />Back</Button>}
              {addStep === 1
                ? <Button type="button" onClick={goToMeasurement}>Next<ChevronRight aria-hidden="true" /></Button>
                : <Button type="button" disabled={createGoal.isPending || updateGoal.isPending || updateGoalKeyResult.isPending} onClick={() => void createObjective()}>{createGoal.isPending || updateGoal.isPending || updateGoalKeyResult.isPending ? "Saving..." : editingGoal ? "Save changes" : "Add"}</Button>}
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
                      <input aria-label="Start date" type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); if (event.target.value) setObjectiveTimeframe(getQuarterLabel(event.target.value)); }} className="h-9 min-w-0 rounded-md border border-input bg-background px-2" />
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
                {!editingSubTopic && <section aria-labelledby="key-results-heading">
                  <h3 id="key-results-heading" className="sr-only">Key results</h3>
                  <div className="space-y-2">{keyResults.map((result, index) => {
                    const itemLabel = addedKeyResultLabel && index === keyResults.length - 1
                      ? addedKeyResultLabel
                      : `Key result ${index + 1}`;
                    return <label key={index} className="flex gap-2"><span className="sr-only">{itemLabel}</span><input aria-label={itemLabel} value={result} onChange={(event) => setKeyResults((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} placeholder={`Add ${itemLabel.toLowerCase()}`} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3" /><Button type="button" size="sm" variant="ghost" onClick={() => setKeyResults((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button></label>;
                  })}</div>
                  <Button type="button" variant="ghost" size="sm" className="mt-2 px-0 text-primary" onClick={() => setKeyResults((current) => [...current, ""])}> <Plus aria-hidden="true" className="size-4" />Add key result</Button>
                </section>}
              </div>
            )}
            {addError && <p role="alert" className="mt-4 text-sm text-destructive">{addError}</p>}
          </form>
        </div>
      </SideDrawer>

      <SideDrawer
        open={Boolean(selectedSubTopic)}
        title={selectedSubTopic ? <><ListChecks aria-hidden="true" className="size-5" /><span className="truncate">{selectedSubTopic.result.name}</span></> : "Subtopic"}
        onClose={() => setSelectedSubTopicId(null)}
        maxWidthClass="data-[side=right]:sm:max-w-[920px]"
      >
        {selectedSubTopic && (() => {
          const { goal, result } = selectedSubTopic;
          const chartPoints = progressChartPoints(goal);
          const currentPoint = chartPoints[chartPoints.length - 1];
          const subTopicStatus = result.completed ? "Closed" : goalStatus(goal);
          const owner = goal.employee
            ? `${goal.employee.firstName} ${goal.employee.lastName}`.trim()
            : "Organization";
          return (
            <div className="-mx-6 -my-5">
              <section className="grid gap-5 border-b border-border bg-muted/20 p-5 sm:grid-cols-2 lg:grid-cols-4">
                <div><p className="text-xs text-muted-foreground">Owner</p><p className="mt-1 font-medium">{owner}</p></div>
                <div><p className="text-xs text-muted-foreground">Target</p><p className="mt-1 font-medium">{result.details.successMetric ? `${progressTypeLabel(result.details.successMetric.progressType)} (${result.details.successMetric.startValue} - ${result.details.successMetric.endValue})` : result.name}</p></div>
                <div><p className="text-xs text-muted-foreground">Timeframe</p><p className="mt-1 font-medium">{getQuarterLabel(result.details.startsAt)} ({formatDate(result.details.startsAt)} - {formatDate(result.details.dueAt)})</p></div>
                <div>
                  <p className="text-xs text-muted-foreground">Description</p>
                  {result.details.description
                    ? <p className="mt-1 font-medium">{result.details.description}</p>
                    : <Button type="button" variant="ghost" size="sm" className="mt-1 px-0 text-primary" onClick={() => { setSelectedSubTopicId(null); openSubTopicEdit(goal, result); }}><Plus aria-hidden="true" />Add description</Button>}
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <p className="text-xs text-muted-foreground">Attachments</p>
                  <p className="mt-1 text-sm text-muted-foreground">Attachments are not available for key results yet.</p>
                </div>
              </section>

              <div role="tablist" aria-label="Subtopic details" className="flex border-b border-border px-5">
                <button type="button" role="tab" aria-selected={subTopicTab === "Progress"} onClick={() => setSubTopicTab("Progress")} className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm ${subTopicTab === "Progress" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}><Activity aria-hidden="true" className="size-4" />Progress</button>
                <button type="button" role="tab" aria-selected={subTopicTab === "Activity"} onClick={() => setSubTopicTab("Activity")} className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm ${subTopicTab === "Activity" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}><CalendarDays aria-hidden="true" className="size-4" />Activity</button>
              </div>

              {subTopicTab === "Progress" ? (
                <section role="tabpanel" aria-label="Progress" className="space-y-5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-lg font-semibold">Progress</h2>
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-32 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-success" style={{ width: `${goal.progress}%` }} /></div>
                      <span className="text-sm font-semibold tabular-nums">{goal.progress}%</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS_TONES[subTopicStatus]}`}>{subTopicStatus}</span>
                      <Button type="button" onClick={() => openProgressDialog(goal)} disabled={result.completed || goal.status === "COMPLETED" || goal.status === "CANCELLED"}><MapPin aria-hidden="true" />Check-in</Button>
                    </div>
                  </div>
                  <div role="img" aria-label={`${result.name} progress history`} className="rounded-md border border-border bg-background p-3">
                    <svg viewBox="0 0 620 220" className="h-56 w-full" preserveAspectRatio="none">
                      {[20, 102, 184].map((y, index) => (
                        <g key={y}>
                          <text x="4" y={y + 4} className="fill-muted-foreground text-[11px]">{100 - index * 50}</text>
                          <line x1="48" y1={y} x2="600" y2={y} className="stroke-border" />
                        </g>
                      ))}
                      <line x1="48" y1="184" x2="590" y2="20" className="stroke-muted-foreground" strokeDasharray="4 4" />
                      <polyline points={chartPoints.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" className="stroke-primary" strokeWidth="2" />
                      <circle cx={currentPoint.x} cy={currentPoint.y} r="4" className="fill-primary" />
                    </svg>
                    <div className="flex justify-end gap-4 text-xs text-muted-foreground"><span>● Current progress</span><span className="text-muted-foreground/60">● Target progress</span></div>
                  </div>
                </section>
              ) : (
                <section role="tabpanel" aria-label="Activity" className="space-y-5 p-5">
                  <form onSubmit={saveSubTopicNote} className="space-y-2">
                    <label htmlFor="subtopic-activity-note" className="text-sm font-medium">Add note</label>
                    <textarea id="subtopic-activity-note" aria-label="Add note" value={activityNote} onChange={(event) => setActivityNote(event.target.value)} rows={4} placeholder="Add note" className="w-full rounded-md border border-input bg-background px-3 py-2" />
                    <div className="flex justify-end"><Button type="submit" disabled={!activityNote.trim() || updateProgress.isPending}>{updateProgress.isPending ? "Adding..." : "Add note"}</Button></div>
                  </form>
                  {goal.history.length ? (
                    <ol className="space-y-4">
                      {[...goal.history].reverse().map((entry) => {
                        const actor = entry.actor ? `${entry.actor.firstName} ${entry.actor.lastName}`.trim() : owner;
                        const status = entry.status === "COMPLETED" ? "Closed" : entry.status.replace(/_/g, " ").toLowerCase();
                        return (
                          <li key={entry.id} className="border-l border-primary/40 pl-4">
                            <p className="font-medium">{entry.comment || `Progress updated to ${entry.progress}%`} <span className="font-normal text-muted-foreground">by {actor}</span></p>
                            <p className="mt-1 text-xs text-muted-foreground">{formatDate(entry.createdAt)} · {entry.progress}% · {status}</p>
                          </li>
                        );
                      })}
                    </ol>
                  ) : <p className="text-sm text-muted-foreground">No activity yet.</p>}
                </section>
              )}
            </div>
          );
        })()}
      </SideDrawer>

      <Dialog open={Boolean(deleteSubTopicTarget)} onOpenChange={(open) => { if (!open) setDeleteSubTopicTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{meQuery.data?.role === "EMPLOYEE" ? "Request sub-objective removal?" : "Delete sub-objective?"}</DialogTitle>
            <DialogDescription>
              {meQuery.data?.role === "EMPLOYEE"
                ? `“${deleteSubTopicTarget?.name}” will stay on the objective unless your manager approves this request.`
                : `This will permanently delete “${deleteSubTopicTarget?.name}” from its parent objective.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteSubTopicTarget(null)}>Cancel</Button>
            <Button type="button" variant="destructive" onClick={() => void confirmDeleteSubTopic()} disabled={deleteGoalKeyResult.isPending}>{deleteGoalKeyResult.isPending ? "Submitting..." : meQuery.data?.role === "EMPLOYEE" ? "Request removal" : "Delete sub-objective"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
          <DialogHeader>
            <DialogTitle>{meQuery.data?.role === "EMPLOYEE" ? "Request objective removal?" : "Delete objective?"}</DialogTitle>
            <DialogDescription>
              {meQuery.data?.role === "EMPLOYEE"
                ? `“${deleteTarget?.title}” will remain visible unless your manager approves this request.`
                : `This will permanently delete “${deleteTarget?.title}” and its progress history.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="destructive" onClick={() => void confirmDelete()} disabled={deleteGoal.isPending}>{deleteGoal.isPending ? "Submitting..." : meQuery.data?.role === "EMPLOYEE" ? "Request removal" : "Delete objective"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
