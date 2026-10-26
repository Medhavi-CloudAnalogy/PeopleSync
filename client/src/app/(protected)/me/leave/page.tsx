"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Info,
  MessageSquare,
  MoreHorizontal,
  PartyPopper,
  Search,
  X,
} from "lucide-react";
import SideDrawer from "@/components/common/SideDrawer";
import {
  type ApplyLeaveInput,
  type Gender,
  type LeaveBalance,
  type LeaveRequest,
  type LeaveStatus,
  useApplyLeave,
  useCancelLeave,
  useLeaveTypes,
  useMyLeaveGender,
  useMyLeaveBalances,
  useMyLeaveRequests,
} from "@/hooks/leave/useLeave";

// Colors for leave balance gauge rings
const RING_COLORS = [
  "#a3e635", // lime
  "#e2d9c2", // cream/beige
  "#38bdf8", // sky blue
  "#a78bfa", // lavender
  "#fca5a5", // peach/coral
  "#facc15", // gold
  "#34d399", // emerald
];

interface DefaultCardDef {
  name: string;
  ringColor: string;
  trackColor?: string;
  isCompOff?: boolean;
  isUnlimited?: boolean;
  defaultAnnualQuota?: string;
  defaultAccrual?: string;
  showAnnualQuotaOnBottomLeft?: boolean;
}

const DEFAULT_LEAVE_CARDS: DefaultCardDef[] = [
  {
    name: "Casual Leave",
    ringColor: "#a3e635", // lime green
    trackColor: "rgba(128,128,128,0.22)",
    isCompOff: false,
    isUnlimited: false,
    defaultAnnualQuota: "7 days",
    defaultAccrual: "Monthly Accrual",
  },
  {
    name: "Comp Offs",
    ringColor: "#38bdf8",
    trackColor: "rgba(128,128,128,0.22)",
    isCompOff: true,
    isUnlimited: false,
    defaultAnnualQuota: "0 day",
    defaultAccrual: "Compensatory Off",
    showAnnualQuotaOnBottomLeft: true,
  },
  {
    name: "Earned Leave",
    ringColor: "#d6c7a1", // khaki / beige
    trackColor: "rgba(128,128,128,0.22)",
    isCompOff: false,
    isUnlimited: false,
    defaultAnnualQuota: "18 days",
    defaultAccrual: "Monthly Accrual",
  },
  {
    name: "Self Marriage Leave",
    ringColor: "#38bdf8", // sky blue
    trackColor: "rgba(128,128,128,0.22)",
    isCompOff: false,
    isUnlimited: false,
    defaultAnnualQuota: "3 days",
    defaultAccrual: "Upfront Accrual",
  },
  {
    name: "Sick Leave",
    ringColor: "#a78bfa", // lavender
    trackColor: "rgba(128,128,128,0.22)",
    isCompOff: false,
    isUnlimited: false,
    defaultAnnualQuota: "12 days",
    defaultAccrual: "Monthly Accrual",
  },
  {
    name: "Unpaid Leave",
    ringColor: "#fca5a5", // peach / coral
    trackColor: "rgba(128,128,128,0.22)",
    isCompOff: false,
    isUnlimited: true,
    defaultAnnualQuota: "∞",
    defaultAccrual: "Unlimited",
    showAnnualQuotaOnBottomLeft: true,
  },
];

function normalizeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isOtherLeaveType(name: string) {
  const normalized = normalizeName(name);
  return ["bereavement", "birthday", "floater", "maternity", "paternity"].some((keyword) =>
    normalized.includes(keyword),
  );
}

function isGenderEligible(
  type: { name: string; applicableGender: Gender | null },
  gender?: Gender | null,
) {
  if (!gender) return true;
  if (type.applicableGender && type.applicableGender !== gender) return false;
  const normalizedName = normalizeName(type.name);
  if (gender === "MALE" && normalizedName.includes("maternity")) return false;
  if (gender === "FEMALE" && normalizedName.includes("paternity")) return false;
  return true;
}

// Colors for consumed leave types donut segments
const DONUT_COLORS = [
  "#eb7573", // coral / salmon
  "#9fc138", // olive green
  "#e2b740", // mustard yellow
  "#967ec4", // purple
  "#38bdf8", // cyan
  "#f472b6", // pink
  "#fb923c", // orange
];

function formatDateDisplay(dateStr?: string | null) {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function parseLocalDate(dateStr: string) {
  if (!dateStr) return new Date();
  if (dateStr.includes("T")) {
    const [datePart] = dateStr.split("T");
    const [y, m, d] = datePart.split("-").map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d);
    }
    return new Date(dateStr);
  }
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }
  return new Date(dateStr);
}

function formatDateTimeDisplay(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "pm" : "am";
  hours = hours % 12;
  hours = hours ? hours : 12;
  const hoursStr = String(hours).padStart(2, "0");
  return `${day} ${month} ${year} ${hoursStr}:${minutes} ${ampm}`;
}

function getCalendarBadge(dateStr?: string | null) {
  if (!dateStr) {
    return { month: "OCT", day: "01", weekday: "MON" };
  }
  const date = parseLocalDate(dateStr);
  if (isNaN(date.getTime())) {
    return { month: "OCT", day: "01", weekday: "MON" };
  }
  const monthNames = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
    "JUL", "AUG", "SEPT", "OCT", "NOV", "DEC"
  ];
  const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  return {
    month: monthNames[date.getMonth()],
    day: String(date.getDate()).padStart(2, "0"),
    weekday: dayNames[date.getDay()],
  };
}

function getRelativeLeaveStatus(fromDateStr?: string, toDateStr?: string): string {
  if (!fromDateStr) return "";
  const fromDate = parseLocalDate(fromDateStr);
  const toDate = parseLocalDate(toDateStr || fromDateStr);
  const now = new Date();
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const toMidnight = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate()).getTime();
  const fromMidnight = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate()).getTime();
  const msPerDay = 1000 * 60 * 60 * 24;

  if (nowMidnight > toMidnight) {
    const diff = Math.round((nowMidnight - toMidnight) / msPerDay);
    return `Leave ended ${diff} ${diff === 1 ? "day" : "days"} ago`;
  } else if (nowMidnight < fromMidnight) {
    const diff = Math.round((fromMidnight - nowMidnight) / msPerDay);
    return `Leave starts in ${diff} ${diff === 1 ? "day" : "days"}`;
  } else {
    return "Leave is currently ongoing";
  }
}

// Circular progress donut gauge for balance cards
function BalanceDonut({
  value,
  available,
  consumed,
  label = "Available",
  ringColor = "#a3e635",
  trackColor = "rgba(128,128,128,0.22)",
  isEmpty = false,
  ratio = 0,
}: {
  value: string;
  available: string;
  consumed: string;
  label?: string;
  ringColor?: string;
  trackColor?: string;
  isEmpty?: boolean;
  ratio?: number;
}) {
  const size = 130;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const availableRatio = Math.min(1, Math.max(0, ratio));

  if (isEmpty) {
    return (
      <div className="flex h-[140px] items-center justify-center">
        <span className="text-xs text-muted-foreground">No data to display.</span>
      </div>
    );
  }

  return (
    <div className="relative flex h-[140px] items-center justify-center">
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        role="img"
        aria-label={`Available: ${available}; Consumed: ${consumed}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor || "rgba(128,128,128,0.22)"}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference * (1 - availableRatio)} ${circumference}`}
          strokeDashoffset={-circumference * availableRatio}
          strokeLinecap="butt"
        >
          <title>Consumed: {consumed}</title>
        </circle>
        {availableRatio > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference * availableRatio} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="butt"
          >
            <title>Available: {available}</title>
          </circle>
        )}
      </svg>
      {/* Center text */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-bold text-foreground sm:text-base leading-tight">{value}</span>
        <span className="text-[11px] text-muted-foreground mt-0.5">{label}</span>
      </div>
    </div>
  );
}


export default function LeavePage() {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  // The dashboard's "Request Leave" link arrives with ?apply=1 to open this form directly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("apply") !== "1") return;
    params.delete("apply");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApplyModalOpen(true);
  }, []);
  const [selectedRequestDetail, setSelectedRequestDetail] = useState<LeaveRequest | null>(null);
  const [requestComments, setRequestComments] = useState<
    Record<string, Array<{ id: string; author: string; timestamp: string; text: string }>>
  >({});
  const [newCommentInput, setNewCommentInput] = useState<string>("");
  const [viewDetailsItem, setViewDetailsItem] = useState<{
    name: string;
    available: string;
    consumed: string;
    accruedSoFar?: string;
    annualQuota: string;
    accrualPolicy?: string;
  } | null>(null);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [compOffModalOpen, setCompOffModalOpen] = useState(false);
  const [infoTooltip, setInfoTooltip] = useState<string | null>(null);

  // Filters for Leave History table
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>("ALL");
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>("ALL");
  const [historySearch, setHistorySearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null);

  // Dynamic GraphQL live queries
  const { data: liveBalances, isLoading: balancesLoading } = useMyLeaveBalances(selectedYear);
  const { data: liveTypes } = useLeaveTypes();
  const { data: employeeGender } = useMyLeaveGender();

  // Fetch paginated history requests
  const { data: liveRequests, isLoading: requestsLoading } = useMyLeaveRequests({
    year: selectedYear,
    page,
    pageSize: 5,
    search: historySearch || undefined,
    status: historyStatusFilter !== "ALL" ? (historyStatusFilter as LeaveStatus) : undefined,
  });

  // Fetch all requests for stats calculation (weekly & monthly distributions)
  const { data: allYearRequestsData } = useMyLeaveRequests({
    year: selectedYear,
    pageSize: 100,
  });

  const applyLeaveMutation = useApplyLeave();
  const cancelLeaveMutation = useCancelLeave();

  // Apply leave form state
  const [applyTypeId, setApplyTypeId] = useState<string>("");
  const [applyFromDate, setApplyFromDate] = useState<string>("");
  const [applyToDate, setApplyToDate] = useState<string>("");
  const applyFromDateInputRef = useRef<HTMLInputElement>(null);
  const applyToDateInputRef = useRef<HTMLInputElement>(null);
  const [applyHalfDay] = useState<"NONE" | "FIRST_HALF" | "SECOND_HALF">("NONE");
  const [applyReason, setApplyReason] = useState<string>("");
  const [applyNotify, setApplyNotify] = useState<string>("");
  const [applyTypeDropdownOpen, setApplyTypeDropdownOpen] = useState<boolean>(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<boolean>(false);

  // Available leave types from live backend
  // Available leave types from live backend (with standard fallback)
  const eligibleLeaveTypes = useMemo(
    () => (liveTypes ?? []).filter((type) => isGenderEligible(type, employeeGender)),
    [liveTypes, employeeGender],
  );
  const eligibleBalances = useMemo(
    () => (liveBalances ?? []).filter((balance) => isGenderEligible(balance.leaveType, employeeGender)),
    [liveBalances, employeeGender],
  );
  const availableLeaveTypes = useMemo(() => {
    if (eligibleBalances.length > 0) {
      return eligibleBalances.map((b) => ({
        id: b.leaveType.id,
        name: b.leaveType.name,
        available: b.leaveType.isUnlimited ? "∞ available" : `${b.available} days available`,
      }));
    }
    if (eligibleLeaveTypes.length > 0) {
      return eligibleLeaveTypes.map((t) => ({
        id: t.id,
        name: t.name,
        available: t.isUnlimited ? "∞ available" : `${t.annualQuota} days quota`,
      }));
    }
    return [
      { id: "casual", name: "Casual Leave", available: "0 days available" },
      { id: "sick", name: "Sick Leave", available: "0 days available" },
      { id: "earned", name: "Earned Leave", available: "0 days available" },
      { id: "marriage", name: "Self Marriage Leave", available: "0 days available" },
      { id: "unpaid", name: "Unpaid Leave", available: "∞ available" },
    ];
  }, [eligibleBalances, eligibleLeaveTypes]);

  const selectedTypeName = useMemo(() => {
    return availableLeaveTypes.find((t) => t.id === applyTypeId)?.name || "";
  }, [availableLeaveTypes, applyTypeId]);

  const formatDatePickerDisplay = (dateStr: string) => {
    if (!dateStr) return "Select date";
    return formatDateDisplay(dateStr);
  };

  const openDatePicker = (input: HTMLInputElement | null) => {
    if (!input) return;
    if (typeof input.showPicker === "function") {
      input.showPicker();
    } else {
      input.focus();
      input.click();
    }
  };

  const calculateDaysCount = () => {
    if (!applyFromDate || !applyToDate) return 0;
    const from = new Date(applyFromDate);
    const to = new Date(applyToDate);
    if (isNaN(from.getTime()) || isNaN(to.getTime()) || to < from) return 0;
    const diffTime = Math.abs(to.getTime() - from.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const calculateDaysText = () => {
    const days = calculateDaysCount();
    if (days === 0) return "0 days";
    if (days === 1) return "1 day";
    return `${days} days`;
  };

  // Pending leave requests from backend
  const pendingRequests = useMemo(() => {
    return (allYearRequestsData?.items || []).filter((r) => r.status === "PENDING");
  }, [allYearRequestsData]);

  // Computed balance cards: merges liveBalances with the 6 standard cards
  // If liveBalances is empty or missing a type, renders the empty component card
  // Computed balance cards: merges liveBalances with the 6 standard cards
  // If no data exists, renders empty card with "No data to display."
  // When data exists, renders the circular gauge graph
  const displayCards = useMemo(() => {
    const liveMap = new Map<string, LeaveBalance>();
    if (eligibleBalances.length > 0) {
      for (const b of eligibleBalances) {
        liveMap.set(normalizeName(b.leaveType.name), b);
      }
    }

    const matchedLiveIds = new Set<string>();

    const cards = DEFAULT_LEAVE_CARDS.map((def, idx) => {
      const norm = normalizeName(def.name);
      const live =
        liveMap.get(norm) ||
        (norm.includes("compoff")
          ? Array.from(liveMap.values()).find((b) =>
            normalizeName(b.leaveType.name).includes("compoff")
          )
          : undefined);

      const liveType = eligibleLeaveTypes.find((t) => normalizeName(t.name) === norm);

      if (live) {
        matchedLiveIds.add(live.id);
        const isUnlimited = live.leaveType.isUnlimited || def.isUnlimited;
        const hasData = def.isUnlimited || live.available > 0 || live.used > 0;
        const availableStr = isUnlimited
          ? "∞"
          : `${live.available} day${live.available === 1 ? "" : "s"}`;
        const availableValue = isUnlimited
          ? "∞ Days"
          : `${live.available} Day${live.available === 1 ? "" : "s"}`;
        const consumedStr = `${live.used} day${live.used === 1 ? "" : "s"}`;
        const accruedStr =
          def.isCompOff || def.name === "Unpaid Leave"
            ? undefined
            : `${live.accruedSoFar} day${live.accruedSoFar === 1 ? "" : "s"}`;
        const quotaStr = isUnlimited
          ? "∞"
          : `${live.annualQuota} day${live.annualQuota === 1 ? "" : "s"}`;
        const totalBalanceDays = live.available + live.used;
        const ratio = isUnlimited
          ? live.used > 0 ? 0.8 : 1
          : totalBalanceDays > 0 ? live.available / totalBalanceDays : 1;

        return {
          id: live.id,
          name: live.leaveType.name,
          ringColor: def.ringColor,
          trackColor: def.trackColor || "rgba(128,128,128,0.22)",
          available: availableStr,
          availableValue,
          consumed: consumedStr,
          accruedSoFar: accruedStr,
          annualQuota: quotaStr,
          ratio,
          isEmpty: !hasData, // Show "No data to display." when no data
          isUnlimited,
          showAnnualQuotaOnBottomLeft: def.showAnnualQuotaOnBottomLeft,
          accrualPolicy: `${live.leaveType.accrual} Accrual`,
        };
      }

      // No live balance allocated in DB -> Empty state with "No data to display."
      const quotaStr = liveType
        ? liveType.isUnlimited
          ? "∞"
          : `${liveType.annualQuota} day${liveType.annualQuota === 1 ? "" : "s"}`
        : def.defaultAnnualQuota || "0 day";

      return {
        id: `empty-${idx}-${def.name}`,
        name: def.name,
        ringColor: def.ringColor,
        trackColor: def.trackColor || "rgba(128,128,128,0.22)",
        available: def.isUnlimited ? "∞" : "0 day",
        availableValue: def.isUnlimited ? "∞ Days" : "0 Days",
        consumed: "0 day",
        accruedSoFar: def.isCompOff || def.name === "Unpaid Leave" ? undefined : "0 day",
        annualQuota: quotaStr,
        ratio: def.isUnlimited ? 1 : 0,
        isEmpty: !def.isUnlimited, // Unlimited leave remains available even before first use.
        isUnlimited: !!def.isUnlimited,
        showAnnualQuotaOnBottomLeft: def.showAnnualQuotaOnBottomLeft,
        accrualPolicy: def.defaultAccrual,
      };
    });

    // Append any extra live balances not in the default 6
    if (eligibleBalances.length > 0) {
      for (const b of eligibleBalances) {
        if (!matchedLiveIds.has(b.id)) {
          if (isOtherLeaveType(b.leaveType.name)) continue;
          const isUnlimited = b.leaveType.isUnlimited;
          const hasData = b.available > 0 || b.used > 0;
          cards.push({
            id: b.id,
            name: b.leaveType.name,
            ringColor: RING_COLORS[cards.length % RING_COLORS.length],
            trackColor: "rgba(128,128,128,0.22)",
            available: isUnlimited
              ? hasData ? "∞" : "0 day"
              : `${b.available} day${b.available === 1 ? "" : "s"}`,
            availableValue: isUnlimited ? "∞ Days" : `${b.available} Days`,
            consumed: `${b.used} day${b.used === 1 ? "" : "s"}`,
            accruedSoFar: `${b.accruedSoFar} day${b.accruedSoFar === 1 ? "" : "s"}`,
            annualQuota: isUnlimited ? "0 day" : `${b.annualQuota} day${b.annualQuota === 1 ? "" : "s"}`,
            ratio: isUnlimited
              ? b.used > 0 ? 0.8 : 1
              : b.available + b.used > 0
                ? b.available / (b.available + b.used)
                : 1,
            isEmpty: !hasData,
            isUnlimited,
            showAnnualQuotaOnBottomLeft: false,
            accrualPolicy: `${b.leaveType.accrual} Accrual`,
          });
        }
      }
    }

    return cards;
  }, [eligibleBalances, eligibleLeaveTypes]);

  // Compute other leave types available banner text
  const otherLeaveTypesNames = useMemo(() => {
    if (eligibleLeaveTypes.length > 0) {
      const displayedSet = new Set(displayCards.map((c) => normalizeName(c.name)));
      const remaining = eligibleLeaveTypes
        .filter((t) => !displayedSet.has(normalizeName(t.name)))
        .map((t) => t.name);
      if (remaining.length > 0) return remaining.join(", ");
    }
    const defaultNames = ["Bereavement Leave", "Birthday Leave", "Floater Leave"];
    if (employeeGender === "MALE") defaultNames.push("Paternity Leave");
    if (employeeGender === "FEMALE") defaultNames.push("Maternity Leave");
    return defaultNames.join(", ");
  }, [eligibleLeaveTypes, displayCards, employeeGender]);

  // 1. Dynamic Weekly Pattern calculation from user's actual requests
  const weeklyStats = useMemo(() => {
    const counts: Record<string, number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };
    const daysMap = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const items = allYearRequestsData?.items || [];

    for (const req of items) {
      if (req.status !== "APPROVED") continue;
      const start = new Date(req.fromDate);
      const end = new Date(req.toDate);
      const curr = new Date(start);
      while (curr <= end) {
        const dayName = daysMap[curr.getUTCDay()];
        if (counts[dayName] !== undefined) {
          counts[dayName] += req.halfDay ? 0.5 : 1;
        }
        curr.setUTCDate(curr.getUTCDate() + 1);
      }
    }
    return counts;
  }, [allYearRequestsData]);

  const maxWeekly = Math.max(1, ...Object.values(weeklyStats));
  const totalWeeklyDays = Object.values(weeklyStats).reduce((a, b) => a + b, 0);

  // 2. Dynamic Consumed Leave Types calculation from liveBalances
  const consumedLeaveTypes = useMemo(() => {
    if (!liveBalances) return [];
    return liveBalances
      .filter((b) => b.used > 0)
      .map((b, i) => ({
        name: b.leaveType.name,
        used: b.used,
        color: DONUT_COLORS[i % DONUT_COLORS.length],
      }));
  }, [liveBalances]);

  const totalConsumedDays = useMemo(() => {
    return (liveBalances || []).reduce((acc, b) => acc + b.used, 0);
  }, [liveBalances]);

  // 3. Dynamic Monthly Stats calculation from user's actual requests
  const monthlyStats = useMemo(() => {
    const months = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const items = allYearRequestsData?.items || [];

    for (const req of items) {
      if (req.status !== "APPROVED") continue;
      const start = new Date(req.fromDate);
      const end = new Date(req.toDate);
      const curr = new Date(start);
      while (curr <= end) {
        const monthIdx = curr.getUTCMonth();
        months[monthIdx] += req.halfDay ? 0.5 : 1;
        curr.setUTCDate(curr.getUTCDate() + 1);
      }
    }
    return months;
  }, [allYearRequestsData]);

  const maxMonthly = Math.max(1, ...monthlyStats);
  const totalMonthlyDays = monthlyStats.reduce((a, b) => a + b, 0);

  // Filtered History Items from backend query
  const historyItems = useMemo(() => {
    const items = liveRequests?.items || [];
    if (historyTypeFilter === "ALL") return items;
    return items.filter((r) =>
      r.leaveType.name.toLowerCase().includes(historyTypeFilter.toLowerCase())
    );
  }, [liveRequests, historyTypeFilter]);

  const totalHistoryCount = liveRequests?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalHistoryCount / 5));

  // Handle apply leave mutation
  const handleApplyLeaveSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setApplyError(null);
    setApplySuccess(false);

    if (!applyFromDate || !applyToDate) {
      setApplyError("Please select both From and To dates.");
      return;
    }

    if (!applyTypeId) {
      setApplyError("Please select a leave type to apply.");
      return;
    }

    try {
      const input: ApplyLeaveInput = {
        leaveTypeId: applyTypeId,
        fromDate: applyFromDate,
        toDate: applyToDate,
        halfDay: applyHalfDay === "NONE" ? null : applyHalfDay,
        reason: applyReason || "Personal Leave",
      };

      await applyLeaveMutation.mutateAsync(input);
      setApplySuccess(true);
      setTimeout(() => {
        setApplyModalOpen(false);
        setApplySuccess(false);
        setApplyFromDate("");
        setApplyToDate("");
        setApplyReason("");
        setApplyTypeId("");
        setApplyNotify("");
      }, 1200);
    } catch (err: unknown) {
      setApplyError(err instanceof Error ? err.message : "Failed to apply for leave");
    }
  };

  const handleCancelLeave = async (id: string) => {
    try {
      await cancelLeaveMutation.mutateAsync({ id, reason: "Cancelled by employee" });
      setActionMenuOpenId(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to cancel leave request");
    }
  };

  const handleAddRequestComment = () => {
    if (!newCommentInput.trim() || !selectedRequestDetail) return;
    const reqId = selectedRequestDetail.id;
    const authorName = selectedRequestDetail.employee
      ? `${selectedRequestDetail.employee.firstName} ${selectedRequestDetail.employee.lastName}`.trim()
      : "Medhavi Anand";
    const commentItem = {
      id: Date.now().toString(),
      author: authorName,
      timestamp: formatDateTimeDisplay(new Date().toISOString()),
      text: newCommentInput.trim(),
    };
    setRequestComments((prev) => ({
      ...prev,
      [reqId]: [...(prev[reqId] || []), commentItem],
    }));
    setNewCommentInput("");
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 px-3 py-5 sm:px-6 lg:px-8">
      {/* Top Section: Heading + Year Selector Row (outside cards) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Pending leave requests{pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ""}
        </h2>

        {/* Extreme right: Year Selector Pill */}
        <div className="relative">
          <select
            aria-label="Select Leave Year"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value));
              setPage(1);
            }}
            className="appearance-none rounded-md border border-border bg-muted py-1.5 pl-3.5 pr-8 text-xs font-medium text-foreground shadow-inner outline-none transition-colors hover:border-border focus:ring-1 focus:ring-[#8b5cf6]"
          >
            <option value={2026}>Jan 2026 - Dec 2026</option>
            <option value={2025}>Jan 2025 - Dec 2025</option>
            <option value={2027}>Jan 2027 - Dec 2027</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {/* Two cards row below heading */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        {/* Box 1 (Left, 3 cols): Pending leave status */}
        <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-5 shadow-lg sm:p-6 lg:col-span-3">
          {pendingRequests.length === 0 ? (
            <>
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-[#4c3187] bg-primary/10 text-violet-600 dark:text-[#c4b5fd]">
                <PartyPopper className="size-6 text-violet-600 dark:text-[#b89eff]" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  Hurray! No pending leave requests
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">Request leave on the right!</p>
              </div>
            </>
          ) : (
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap gap-3">
                {pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-4 rounded-md border border-border bg-card px-4 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{req.leaveType.name}</span>
                      <span className="ml-2 text-muted-foreground">
                        {formatDateDisplay(req.fromDate)} – {formatDateDisplay(req.toDate)} ({req.days}d)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelLeave(req.id)}
                      className="text-rose-400 hover:text-rose-300 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Box 2 (Right, 1 col): Request Leave actions */}
        <div className="flex flex-col justify-center gap-2 rounded-lg border border-border bg-card p-4 shadow-lg sm:p-5 lg:col-span-1">
          <button
            type="button"
            onClick={() => {
              setApplyError(null);
              setApplyModalOpen(true);
            }}
            className="w-full rounded-md bg-[#b89eff] py-2 px-4 text-xs font-semibold text-[#1e143b] shadow-md transition-all hover:bg-[#c9b3ff] active:scale-[0.98]"
          >
            Request Leave
          </button>
          <div className="flex flex-col gap-1 pt-1">
            <button
              type="button"
              onClick={() => setCompOffModalOpen(true)}
              className="text-left text-xs text-sky-600 dark:text-[#38bdf8] transition-colors hover:underline"
            >
              Request Credit for Compensatory Off
            </button>
            <button
              type="button"
              onClick={() => setPolicyModalOpen(true)}
              className="text-left text-xs text-sky-600 dark:text-[#38bdf8] transition-colors hover:underline"
            >
              Leave Policy Explanation
            </button>
          </div>
        </div>
      </div>

      {/* Section: My Leave Stats */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">My Leave Stats</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Card 1: Weekly Pattern */}
          <div className="flex h-[195px] flex-col justify-between rounded-md border border-border bg-background p-4 sm:p-5 shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm font-normal text-foreground">Weekly Pattern</span>
              <button
                type="button"
                aria-label="Weekly pattern info"
                onClick={() => setInfoTooltip(infoTooltip === "weekly" ? null : "weekly")}
                className="text-muted-foreground/70 transition-colors hover:text-foreground/80"
              >
                <Info className="size-4" />
              </button>
            </div>
            {infoTooltip === "weekly" && (
              <p className="rounded bg-muted p-2 text-[11px] text-foreground/80">
                Shows which days of the week you take leave most frequently.
              </p>
            )}

            {/* Chart Area */}
            <div className="relative mt-auto flex flex-col justify-end">
              <div className="absolute inset-x-0 top-3 border-t border-border" />

              <div className="flex h-[82px] items-end justify-between px-2">
                {[
                  { day: "Mon", count: weeklyStats.Mon },
                  { day: "Tue", count: weeklyStats.Tue },
                  { day: "Wed", count: weeklyStats.Wed },
                  { day: "Thu", count: weeklyStats.Thu },
                  { day: "Fri", count: weeklyStats.Fri },
                  { day: "Sat", count: weeklyStats.Sat },
                  { day: "Sun", count: weeklyStats.Sun },
                ].map((item) => {
                  const height =
                    totalWeeklyDays > 0 && item.count > 0
                      ? Math.max(6, Math.round((item.count / maxWeekly) * 68))
                      : 2; // Flat 2px baseline dash when 0

                  return (
                    <div key={item.day} className="flex w-9 flex-col items-center">
                      <div
                        className="rounded-none bg-[#967ec4] transition-all"
                        style={{ height: `${height}px`, width: "22px" }}
                        title={`${item.day}: ${item.count} day(s)`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Labels */}
              <div className="mt-2.5 flex justify-between px-2 text-[12px] text-foreground/80">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                  <span key={day} className="w-9 text-center font-normal text-foreground/80">
                    {day}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Card 2: Consumed Leave Types */}
          <div className="flex h-[195px] flex-col justify-between rounded-md border border-border bg-background p-4 sm:p-5 shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm font-normal text-foreground">Consumed Leave Types</span>
              <button
                type="button"
                aria-label="Consumed leave types info"
                onClick={() => setInfoTooltip(infoTooltip === "consumed" ? null : "consumed")}
                className="text-muted-foreground/70 transition-colors hover:text-foreground/80"
              >
                <Info className="size-4" />
              </button>
            </div>
            {infoTooltip === "consumed" && (
              <p className="rounded bg-muted p-2 text-[11px] text-foreground/80">
                Distribution of leave types consumed throughout the year.
              </p>
            )}

            {/* Donut Chart: Calculated dynamically */}
            <div className="relative my-auto flex items-center justify-center">
              {totalConsumedDays === 0 ? (
                <div className="flex flex-col items-center justify-center">
                  <svg width={122} height={122} viewBox="0 0 122 122">
                    <circle cx={61} cy={61} r={41} fill="none" stroke="#13243a" strokeWidth={17} />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[12px] font-normal leading-tight text-muted-foreground">Leave</span>
                    <span className="text-[12px] font-normal leading-tight text-muted-foreground">Types</span>
                  </div>
                </div>
              ) : (
                (() => {
                  let cumulativeAngle = 0;
                  const circumference = 257.6; // 2 * PI * 41

                  return (
                    <div className="relative flex items-center justify-center">
                      <svg width={122} height={122} viewBox="0 0 122 122" className="-rotate-90">
                        <circle cx={61} cy={61} r={41} fill="none" stroke="#13243a" strokeWidth={17} />
                        {consumedLeaveTypes.map((t) => {
                          const fraction = t.used / totalConsumedDays;
                          const dashLength = fraction * circumference;
                          const currentAngle = cumulativeAngle;
                          cumulativeAngle += fraction * 360;

                          return (
                            <circle
                              key={t.name}
                              cx={61}
                              cy={61}
                              r={41}
                              fill="none"
                              stroke={t.color}
                              strokeWidth={17}
                              strokeDasharray={circumference}
                              strokeDashoffset={circumference - dashLength}
                              className="transition-opacity hover:opacity-75"
                              style={{
                                transformOrigin: "center",
                                transform: `rotate(${currentAngle}deg)`,
                              }}
                            >
                              <title>{`${t.name}: ${t.used} ${t.used === 1 ? "day" : "days"} consumed`}</title>
                            </circle>
                          );
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[12px] font-normal leading-tight text-foreground">Leave</span>
                        <span className="text-[12px] font-normal leading-tight text-foreground">Types</span>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>

          {/* Card 3: Monthly Stats */}
          <div className="flex h-[195px] flex-col justify-between rounded-md border border-border bg-background p-4 sm:p-5 shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm font-normal text-foreground">Monthly Stats</span>
              <button
                type="button"
                aria-label="Monthly stats info"
                onClick={() => setInfoTooltip(infoTooltip === "monthly" ? null : "monthly")}
                className="text-muted-foreground/70 transition-colors hover:text-foreground/80"
              >
                <Info className="size-4" />
              </button>
            </div>
            {infoTooltip === "monthly" && (
              <p className="rounded bg-muted p-2 text-[11px] text-foreground/80">
                Monthly breakdown of days taken on leave.
              </p>
            )}

            {/* Chart Area */}
            <div className="relative mt-auto flex flex-col justify-end">
              <div className="absolute inset-x-0 top-3 border-t border-border" />

              <div className="flex h-[82px] items-end justify-between px-0.5">
                {[
                  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
                ].map((m, idx) => {
                  const count = monthlyStats[idx];
                  const height =
                    totalMonthlyDays > 0 && count > 0
                      ? Math.max(6, Math.round((count / maxMonthly) * 72))
                      : 2; // Flat 2px baseline dash when 0

                  return (
                    <div key={m} className="flex flex-1 flex-col items-center">
                      <div
                        className="rounded-none bg-[#967ec4] transition-all"
                        style={{ height: `${height}px`, width: "16px" }}
                        title={`${m}: ${count} day(s)`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Labels */}
              <div className="mt-2.5 flex justify-between px-0.5 text-[11px] text-foreground/80">
                {[
                  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
                ].map((month) => (
                  <span key={month} className="flex-1 text-center font-normal text-foreground/80">
                    {month}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Leave Balances */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">Leave Balances</h2>

        {balancesLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-lg border border-border bg-card p-4"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {displayCards.map((card) => (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow transition-all hover:border-border"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">{card.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setViewDetailsItem({
                        name: card.name,
                        available: card.available,
                        consumed: card.consumed,
                        accruedSoFar: card.accruedSoFar,
                        annualQuota: card.annualQuota,
                        accrualPolicy: card.accrualPolicy,
                      })
                    }
                    className="text-xs text-indigo-600 dark:text-[#818cf8] transition-colors hover:underline"
                  >
                    View details
                  </button>
                </div>

                {/* Gauge Donut or Centered Empty State */}
                <div className="my-2">
                  <BalanceDonut
                    value={card.availableValue}
                    available={card.available}
                    consumed={card.consumed}
                    label="Available"
                    ringColor={card.ringColor}
                    trackColor={card.trackColor}
                    isEmpty={card.isEmpty}
                    ratio={card.ratio}
                  />
                </div>

                {/* 2x2 Stats Grid with subtle dividers */}
                <div className="grid grid-cols-2 gap-y-3 border-t border-border pt-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Available</p>
                    <p className="font-semibold text-foreground">{card.available}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Consumed</p>
                    <p className="font-semibold text-foreground">{card.consumed}</p>
                  </div>
                  {card.accruedSoFar !== undefined ? (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Accrued so far
                      </p>
                      <p className="font-semibold text-foreground">{card.accruedSoFar}</p>
                    </div>
                  ) : card.showAnnualQuotaOnBottomLeft ? (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Annual Quota
                      </p>
                      <p className="font-semibold text-foreground">{card.annualQuota}</p>
                    </div>
                  ) : (
                    <div></div>
                  )}
                  {!card.showAnnualQuotaOnBottomLeft && card.annualQuota !== undefined && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Annual Quota
                      </p>
                      <p className="font-semibold text-foreground">{card.annualQuota}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Other Leave Types Banner */}
        <div className="rounded-lg border border-border bg-card p-4 text-xs shadow">
          <span className="font-medium text-foreground/80">Other Leave Types Available :</span>
          <span className="ml-3 text-muted-foreground">{otherLeaveTypesNames}</span>
        </div>
      </section>

      {/* Section: Leave History */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">Leave History</h2>

        {/* Filters & Search Toolbar */}
        <div className="flex flex-col gap-3 rounded-t-lg border-b border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Leave Type filter */}
            <div className="relative">
              <select
                aria-label="Filter by Leave Type"
                value={historyTypeFilter}
                onChange={(e) => {
                  setHistoryTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="appearance-none rounded-md border border-border bg-muted py-2 pl-3 pr-8 text-xs text-foreground outline-none transition-colors hover:border-border focus:border-[#8b5cf6]"
              >
                <option value="ALL">Leave Type</option>
                {liveTypes?.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
            </div>

            {/* Status filter */}
            <div className="relative">
              <select
                aria-label="Filter by Status"
                value={historyStatusFilter}
                onChange={(e) => {
                  setHistoryStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="appearance-none rounded-md border border-border bg-muted py-2 pl-3 pr-8 text-xs text-foreground outline-none transition-colors hover:border-border focus:border-[#8b5cf6]"
              >
                <option value="ALL">Status</option>
                <option value="APPROVED">Approved</option>
                <option value="PENDING">Pending</option>
                <option value="REJECTED">Rejected</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search"
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setPage(1);
                }}
                className="rounded-md border border-border bg-muted py-2 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors hover:border-border focus:border-[#8b5cf6]"
              />
            </div>
          </div>

          {/* Total counter */}
          <div className="text-xs text-muted-foreground">Total: {totalHistoryCount}</div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto rounded-b-lg border border-t-0 border-border bg-card">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-border bg-background text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-[#38bdf8]">
              <tr>
                <th scope="col" className="px-4 py-3.5">LEAVE DATES</th>
                <th scope="col" className="px-4 py-3.5">LEAVE TYPE</th>
                <th scope="col" className="px-4 py-3.5">STATUS</th>
                <th scope="col" className="px-4 py-3.5">REQUESTED BY</th>
                <th scope="col" className="px-4 py-3.5">ACTION TAKEN ON</th>
                <th scope="col" className="px-4 py-3.5">LEAVE NOTE</th>
                <th scope="col" className="px-4 py-3.5">REJECT/CANCELLATION REA</th>
                <th scope="col" className="px-4 py-3.5 text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {requestsLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    Loading leave requests...
                  </td>
                </tr>
              ) : historyItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    No leave requests found for {selectedYear}.
                  </td>
                </tr>
              ) : (
                historyItems.map((row: LeaveRequest) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRequestDetail(row)}
                    className="cursor-pointer transition-colors hover:bg-muted"
                  >
                    {/* Leave Dates */}
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      <p className="font-semibold">{formatDateDisplay(row.fromDate)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {row.days} Day{row.days > 1 ? "s" : ""}
                      </p>
                    </td>

                    {/* Leave Type */}
                    <td className="px-4 py-3.5 text-foreground">
                      <p className="font-medium">{row.leaveType.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        Requested on {formatDateDisplay(row.createdAt)}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-semibold ${row.status === "APPROVED"
                            ? "text-emerald-400"
                            : row.status === "CANCELLED"
                              ? "text-foreground/80"
                              : row.status === "REJECTED"
                                ? "text-rose-400"
                                : "text-amber-400"
                          }`}
                      >
                        {row.status.charAt(0) + row.status.slice(1).toLowerCase()}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {(row.status === "APPROVED" || row.status === "REJECTED") && row.reviewedBy
                          ? `by ${row.reviewedBy.firstName} ${row.reviewedBy.lastName}`
                          : row.status === "CANCELLED"
                            ? `by ${row.employee.firstName} ${row.employee.lastName}`
                            : row.status === "PENDING"
                              ? "Pending Review"
                              : ""}
                      </p>
                    </td>

                    {/* Requested By */}
                    <td className="px-4 py-3.5 text-foreground">
                      {row.employee
                        ? `${row.employee.firstName} ${row.employee.lastName ? row.employee.lastName : ""}`: "-"}
                    </td>

                    {/* Action Taken On */}
                    <td className="px-4 py-3.5 text-foreground/80">
                      {row.reviewedAt ? formatDateDisplay(row.reviewedAt) : "-"}
                    </td>

                    {/* Leave Note */}
                    <td className="max-w-[200px] truncate px-4 py-3.5 text-foreground/80" title={row.reason}>
                      {row.reason}
                    </td>

                    {/* Rejection / Cancellation Reason */}
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {row.status === "REJECTED"
                        ? row.reviewNote || ""
                        : row.status === "CANCELLED"
                          ? row.cancelReason || ""
                          : ""}
                    </td>

                    {/* Actions */}
                    <td
                      className="relative px-4 py-3.5 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label="Actions menu"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionMenuOpenId(actionMenuOpenId === row.id ? null : row.id);
                        }}
                        className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>

                      {/* Dropdown Menu for Action */}
                      {actionMenuOpenId === row.id && (
                        <div className="absolute right-4 top-10 z-20 w-36 rounded-md border border-border bg-card py-1 text-left shadow-xl">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRequestDetail(row);
                              setActionMenuOpenId(null);
                            }}
                            className="block w-full px-3 py-1.5 text-xs text-foreground hover:bg-muted"
                          >
                            View Details
                          </button>
                          {row.status === "PENDING" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCancelLeave(row.id);
                                setActionMenuOpenId(null);
                              }}
                              className="block w-full px-3 py-1.5 text-xs text-rose-400 hover:bg-muted"
                            >
                              Cancel Request
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination Footer */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row">
            <span className="text-xs text-muted-foreground">
              {totalHistoryCount === 0
                ? "0 to 0 of 0"
                : `${(page - 1) * 5 + 1} to ${Math.min(page * 5, totalHistoryCount)} of ${totalHistoryCount}`}
            </span>
            <div className="flex items-center space-x-1.5 text-xs text-muted-foreground">
              <button
                type="button"
                aria-label="First page"
                disabled={page <= 1}
                onClick={() => setPage(1)}
                className="rounded p-1 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <ChevronsLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded p-1 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-2 font-medium text-foreground">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded p-1 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Last page"
                disabled={page >= totalPages}
                onClick={() => setPage(totalPages)}
                className="rounded p-1 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <ChevronsRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* DRAWER: Request Leave Slide-over */}
      <SideDrawer
        open={applyModalOpen}
        title="Request Leave"
        onClose={() => setApplyModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setApplyModalOpen(false)}
              className="rounded-md px-4 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleApplyLeaveSubmit()}
              disabled={applyLeaveMutation.isPending || applySuccess}
              className="rounded-md bg-[#b89eff] px-5 py-2 text-xs font-semibold text-[#1e143b] shadow transition-all hover:bg-[#c9b3ff] active:scale-[0.98] disabled:opacity-50"
            >
              {applyLeaveMutation.isPending ? "Requesting..." : "Request"}
            </button>
          </>
        }
      >
        {applyError && (
          <div role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {applyError}
          </div>
        )}

        {applySuccess ? (
          <div className="my-12 flex flex-col items-center justify-center text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="size-6" />
            </div>
            <h4 className="mt-3 text-base font-semibold text-foreground">Leave Requested Successfully</h4>
            <p className="mt-1 text-xs text-muted-foreground">Your leave application has been submitted for review.</p>
          </div>
        ) : (
          <>
            {/* Date Range Selection Box */}
            <div className="relative rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                {/* From */}
                <div className="flex flex-col">
                  <span className="text-xs font-normal text-muted-foreground">From</span>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openDatePicker(applyFromDateInputRef.current)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openDatePicker(applyFromDateInputRef.current);
                      }
                    }}
                    className="relative mt-1 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-foreground">
                      {formatDatePickerDisplay(applyFromDate)}
                    </span>
                    <input
                      ref={applyFromDateInputRef}
                      type="date"
                      aria-label="From Date"
                      value={applyFromDate}
                      onChange={(e) => setApplyFromDate(e.target.value)}
                      className="pointer-events-none absolute inset-0 opacity-0"
                    />
                  </div>
                </div>

                {/* Center Days Pill */}
                <div className="rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-foreground/80">
                  {calculateDaysText()}
                </div>

                {/* To */}
                <div className="flex flex-col items-end">
                  <span className="text-xs font-normal text-muted-foreground">To</span>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openDatePicker(applyToDateInputRef.current)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openDatePicker(applyToDateInputRef.current);
                      }
                    }}
                    className="relative mt-1 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-foreground text-right">
                      {formatDatePickerDisplay(applyToDate)}
                    </span>
                    <input
                      ref={applyToDateInputRef}
                      type="date"
                      aria-label="To Date"
                      value={applyToDate}
                      onChange={(e) => setApplyToDate(e.target.value)}
                      className="pointer-events-none absolute inset-0 opacity-0"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Select type of leave you want to apply */}
            <div>
              <label className="mb-2 block text-xs sm:text-sm font-medium text-foreground">
                Select type of leave you want to apply
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setApplyTypeDropdownOpen(!applyTypeDropdownOpen)}
                  className="flex w-full items-center justify-between rounded-md border border-border bg-background px-3.5 py-2.5 text-xs sm:text-sm text-foreground/80 transition-colors hover:border-border"
                >
                  <span className={selectedTypeName ? "text-foreground" : "text-muted-foreground"}>
                    {selectedTypeName || "Select"}
                  </span>
                  <ChevronDown className="size-4 text-muted-foreground" />
                </button>

                {applyTypeDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-md border border-border bg-card py-1 shadow-2xl">
                    {availableLeaveTypes.length === 0 ? (
                      <div className="px-3.5 py-2 text-xs text-muted-foreground">
                        No leave types available
                      </div>
                    ) : (
                      availableLeaveTypes.map((type) => (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => {
                            setApplyTypeId(type.id);
                            setApplyTypeDropdownOpen(false);
                          }}
                          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs text-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <span className="font-medium">{type.name}</span>
                          <span className="text-[11px] text-muted-foreground">{type.available}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="mb-2 block text-xs sm:text-sm font-medium text-foreground">
                Note
              </label>
              <textarea
                rows={4}
                placeholder="Type here"
                value={applyReason}
                onChange={(e) => setApplyReason(e.target.value)}
                className="w-full resize-none rounded-md border border-border bg-background p-3 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-[#8b5cf6]"
              />
            </div>

            {/* Notify */}
            <div>
              <label className="mb-2 block text-xs sm:text-sm font-medium text-foreground">
                Notify
              </label>
              <input
                type="text"
                placeholder="Search employee"
                value={applyNotify}
                onChange={(e) => setApplyNotify(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3.5 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-[#8b5cf6]"
              />
            </div>
          </>
        )}
      </SideDrawer>

      {/* MODAL 2: View Details Modal */}
      {viewDetailsItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-breakdown-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 id="leave-breakdown-title" className="text-base font-semibold text-foreground">
                {viewDetailsItem.name} Breakdown
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setViewDetailsItem(null)}
                className="rounded text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Available Balance:</span>
                <span className="font-semibold text-emerald-400">{viewDetailsItem.available}</span>
              </div>
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Consumed / Used:</span>
                <span className="font-semibold text-foreground">{viewDetailsItem.consumed}</span>
              </div>
              {viewDetailsItem.accruedSoFar && (
                <div className="flex justify-between border-b border-border py-2">
                  <span className="text-muted-foreground">Accrued So Far:</span>
                  <span className="font-semibold text-foreground">{viewDetailsItem.accruedSoFar}</span>
                </div>
              )}
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Annual Quota:</span>
                <span className="font-semibold text-foreground">{viewDetailsItem.annualQuota}</span>
              </div>
              {viewDetailsItem.accrualPolicy && (
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Accrual Policy:</span>
                  <span className="font-medium text-foreground/80">{viewDetailsItem.accrualPolicy}</span>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setViewDetailsItem(null)}
                className="rounded-md bg-muted px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Leave Policy Explanation Modal */}
      {policyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-explanation-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 id="policy-explanation-title" className="text-base font-semibold text-foreground">
                Leave Policy Explanation
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setPolicyModalOpen(false)}
                className="rounded text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-xs leading-relaxed text-foreground/80">
              <div>
                <h4 className="font-semibold text-foreground">1. Accrual Calculation</h4>
                <p className="mt-1 text-muted-foreground">
                  Leaves with monthly accrual are credited proportionally at the start of each month (1/12th of total annual quota). Upfront leaves are available from January 1st.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">2. Carry Forward</h4>
                <p className="mt-1 text-muted-foreground">
                  Unused Earned Leave can be carried forward up to maximum permissible limit at year-end. Casual and Sick leaves lapse automatically at the end of the calendar year.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">3. Half-Day Requests</h4>
                <p className="mt-1 text-muted-foreground">
                  Half-day leave counts as 0.5 working day and keeps your attendance session open for clocking in during the remaining half day.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">4. Notice & Backdated Limits</h4>
                <p className="mt-1 text-muted-foreground">
                  Planned leaves require advance notice per company guidelines. Backdated requests must be submitted within policy deadlines.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setPolicyModalOpen(false)}
                className="rounded-md bg-[#8b5cf6] px-5 py-2 text-xs font-semibold text-white hover:bg-[#7c3aed]"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Compensatory Off Credit Modal */}
      {compOffModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compoff-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 id="compoff-title" className="text-base font-semibold text-foreground">
                Request Compensatory Off Credit
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setCompOffModalOpen(false)}
                className="rounded text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p className="text-foreground/80">
                You can claim comp-off credit for working on non-working days (weekends or public holidays) with prior approval.
              </p>
              <div>
                <label htmlFor="worked-date-input" className="block font-medium text-foreground/80">
                  Date Worked
                </label>
                <input
                  id="worked-date-input"
                  type="date"
                  className="mt-1.5 w-full rounded-md border border-border bg-muted px-3 py-2 text-xs text-foreground outline-none focus:border-[#8b5cf6]"
                />
              </div>
              <div>
                <label htmlFor="justification-textarea" className="block font-medium text-foreground/80">
                  Justification / Project Task
                </label>
                <textarea
                  id="justification-textarea"
                  rows={3}
                  placeholder="Describe the overtime work performed..."
                  className="mt-1.5 w-full rounded-md border border-border bg-muted p-2.5 text-xs text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-[#8b5cf6]"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCompOffModalOpen(false)}
                className="rounded-md border border-border px-4 py-2 text-xs font-medium text-foreground/80 hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setCompOffModalOpen(false)}
                className="rounded-md bg-[#8b5cf6] px-5 py-2 text-xs font-semibold text-white hover:bg-[#7c3aed]"
              >
                Submit Claim
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL 5: Leave Request Details Modal (matching exact Keka HRMS screenshot) */}
      {selectedRequestDetail && (() => {
        const req = selectedRequestDetail;
        const requesterName = req.employee
          ? `${req.employee.firstName} ${req.employee.lastName}`.trim()
          : "Medhavi Anand";
        const initials =
          requesterName
            .split(" ")
            .map((w) => w[0])
            .join("")
            .toUpperCase()
            .slice(0, 2) || "MA";
        const requestedDateStr = formatDateTimeDisplay(req.createdAt || req.fromDate);
        const calBadge = getCalendarBadge(req.fromDate);
        const relativeStatus = getRelativeLeaveStatus(req.fromDate, req.toDate);
        const daysText = `${req.days} ${req.days === 1 ? "day" : "days"} of ${req.leaveType?.name || "Earned Leave"}`;
        const reviewerName = req.reviewedBy
          ? `${req.reviewedBy.firstName} ${req.reviewedBy.lastName}`.trim()
          : "Unknown reviewer";
        const actionDateStr = formatDateTimeDisplay(req.cancelledAt || req.reviewedAt || req.createdAt);
        const commentsForThis = requestComments[req.id] || [];

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-request-details-title"
            className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
            onClick={() => setSelectedRequestDetail(null)}
          >
            <div
              className="relative flex h-full w-full max-w-[620px] flex-col overflow-hidden border-l border-border bg-background shadow-2xl animate-in slide-in-from-right duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Top Header */}
              <div className="flex items-center justify-between border-b border-border px-6 py-5">
                <h2 id="leave-request-details-title" className="text-base font-medium tracking-wide text-foreground sm:text-lg">
                  Leave Request Details
                </h2>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setSelectedRequestDetail(null)}
                  className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Drawer Content Area */}
              <div className="flex flex-1 flex-col overflow-y-auto p-5 sm:p-6">
                {/* Boxed Card matching screenshot */}
                <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card">
                  {/* Requester Bar */}
                  <div className="flex items-center gap-3.5 px-5 py-4">
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-full border border-slate-400/40 bg-gradient-to-tr from-slate-700 to-slate-500 shadow-inner flex items-center justify-center text-sm font-semibold text-foreground">
                      <span>{initials}</span>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold leading-tight text-foreground sm:text-base">
                        {requesterName}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Requested by {requesterName} on {requestedDateStr}
                      </p>
                    </div>
                  </div>

                  <div className="border-b border-border" />

                  {/* Card Body */}
                  <div className="flex-1 space-y-5 p-5 sm:p-6">
                    {/* Calendar Badge + Duration */}
                    <div className="flex items-center gap-4">
                      <div className="w-[74px] shrink-0 overflow-hidden rounded-md border border-border bg-card text-center shadow-xs">
                        <div className="bg-primary/10 py-1 text-[10px] font-bold uppercase tracking-wider text-fuchsia-600 dark:text-[#d685ef]">
                          {calBadge.month}
                        </div>
                        <div className="py-1 text-2xl font-bold text-foreground">
                          {calBadge.day}
                        </div>
                        <div className="pb-1.5 text-[10px] font-semibold uppercase text-muted-foreground">
                          {calBadge.weekday}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-foreground sm:text-base">
                          {daysText}
                        </h4>
                        {relativeStatus && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {relativeStatus}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Teammates Notice */}
                    <div className="pt-1">
                      <p className="text-xs font-medium text-foreground sm:text-sm">
                        No teammates are on leave on this day
                      </p>
                    </div>

                    {/* Activity Timeline */}
                    <div className="space-y-4 pt-1">
                      {/* Item 1: Requester Submission */}
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-500/40 bg-muted text-[10px] font-semibold text-foreground sm:size-7">
                          {initials}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-xs font-semibold text-foreground">
                              {requesterName}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {requestedDateStr}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-foreground/80">
                            {req.reason || "Leave requested"}
                          </p>
                        </div>
                      </div>

                      {/* Item 2: Status Outcome */}
                      {req.status === "CANCELLED" && (
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-rose-500 text-rose-500">
                            <X className="size-3" strokeWidth={2.5} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                Cancelled by {requesterName}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {actionDateStr}
                              </span>
                            </div>
                            {req.cancelReason && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {req.cancelReason}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {req.status === "APPROVED" && (
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-emerald-500 text-emerald-400">
                            <Check className="size-3" strokeWidth={2.5} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                Approved by {reviewerName}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {actionDateStr}
                              </span>
                            </div>
                            {req.reviewNote && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {req.reviewNote}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {req.status === "REJECTED" && (
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-rose-500 text-rose-500">
                            <X className="size-3" strokeWidth={2.5} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                Rejected by {reviewerName}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {actionDateStr}
                              </span>
                            </div>
                            {req.reviewNote && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {req.reviewNote}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {req.status === "PENDING" && (
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-amber-500 text-amber-400">
                            <Clock className="size-3" strokeWidth={2.5} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                Awaiting manager or HR review
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                Awaiting review
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Item 3+: Added comments */}
                      {commentsForThis.map((c) => (
                        <div key={c.id} className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-500/40 bg-muted text-[10px] font-semibold text-foreground sm:size-7">
                            {c.author.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                {c.author}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {c.timestamp}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-foreground/80">{c.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Add comment input bar */}
                  <div className="mt-auto flex items-center border-t border-border bg-background/50">
                    <input
                      type="text"
                      placeholder="Add comment"
                      value={newCommentInput}
                      onChange={(e) => setNewCommentInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleAddRequestComment();
                        }
                      }}
                      className="flex-1 bg-transparent px-5 py-3.5 text-xs text-foreground placeholder:text-muted-foreground/70 outline-none"
                    />
                    <div className="flex items-center justify-center border-l border-border px-4 py-2.5">
                      <button
                        type="button"
                        aria-label="Send comment"
                        onClick={handleAddRequestComment}
                        className="rounded-md border border-border bg-card p-2 text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                      >
                        <MessageSquare className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
