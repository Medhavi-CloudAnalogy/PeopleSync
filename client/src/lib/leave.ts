import type { Gender, LeaveBalance, LeaveRequest, LeaveType } from "@/hooks/leave/useLeave";
import { formatUserDate } from "@/lib/user-preferences";

// Theme chart variables, so rings and donuts adapt to light and dark mode
const chart = (n: number) => `var(--chart-${n})`;
export const RING_COLORS = [1, 2, 3, 4, 5].map(chart);
export const DONUT_COLORS = [4, 1, 3, 5, 2].map(chart);
const TRACK_COLOR = "rgba(128,128,128,0.22)";

export const HISTORY_PAGE_SIZE = 5;
export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

export interface BalanceCard {
  id: string;
  name: string;
  ringColor: string;
  trackColor: string;
  available: string;
  availableValue: string;
  consumed: string;
  accruedSoFar?: string;
  annualQuota: string;
  ratio: number;
  isEmpty: boolean;
  isUnlimited: boolean;
  showAnnualQuotaOnBottomLeft?: boolean;
  accrualPolicy?: string;
}

export type BalanceDetails = Pick<
  BalanceCard,
  "name" | "available" | "consumed" | "accruedSoFar" | "annualQuota" | "accrualPolicy"
>;

interface DefaultCardDef {
  name: string;
  ringColor: string;
  isCompOff?: boolean;
  isUnlimited?: boolean;
  defaultAnnualQuota: string;
  defaultAccrual: string;
  showAnnualQuotaOnBottomLeft?: boolean;
}

const DEFAULT_LEAVE_CARDS: DefaultCardDef[] = [
  { name: "Casual Leave", ringColor: chart(1), defaultAnnualQuota: "7 days", defaultAccrual: "Monthly Accrual" },
  {
    name: "Comp Offs",
    ringColor: chart(2),
    isCompOff: true,
    defaultAnnualQuota: "0 day",
    defaultAccrual: "Compensatory Off",
    showAnnualQuotaOnBottomLeft: true,
  },
  { name: "Earned Leave", ringColor: chart(3), defaultAnnualQuota: "18 days", defaultAccrual: "Monthly Accrual" },
  { name: "Self Marriage Leave", ringColor: chart(2), defaultAnnualQuota: "3 days", defaultAccrual: "Upfront Accrual" },
  { name: "Sick Leave", ringColor: chart(5), defaultAnnualQuota: "12 days", defaultAccrual: "Monthly Accrual" },
  {
    name: "Unpaid Leave",
    ringColor: chart(4),
    isUnlimited: true,
    defaultAnnualQuota: "∞",
    defaultAccrual: "Unlimited",
    showAnnualQuotaOnBottomLeft: true,
  },
];

export function normalizeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isOtherLeaveType(name: string) {
  const normalized = normalizeName(name);
  return ["bereavement", "birthday", "floater", "maternity", "paternity"].some((keyword) =>
    normalized.includes(keyword),
  );
}

export function isGenderEligible(type: { name: string; applicableGender: Gender | null }, gender?: Gender | null) {
  if (!gender) return true;
  if (type.applicableGender && type.applicableGender !== gender) return false;
  const normalizedName = normalizeName(type.name);
  if (gender === "MALE" && normalizedName.includes("maternity")) return false;
  if (gender === "FEMALE" && normalizedName.includes("paternity")) return false;
  return true;
}

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

export function formatDateDisplay(dateStr?: string | null) {
  if (!dateStr) return "-";
  return formatUserDate(dateStr);
}

export function parseLocalDate(dateStr: string) {
  if (!dateStr) return new Date();
  const [datePart] = dateStr.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  if (y && m && d) return new Date(y, m - 1, d);
  return new Date(dateStr);
}

export function formatDateTimeDisplay(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const hours = date.getHours() % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = date.getHours() >= 12 ? "pm" : "am";
  return `${formatUserDate(date)} ${String(hours).padStart(2, "0")}:${minutes} ${ampm}`;
}

export function getDashboardLeaveBalances(balances: LeaveBalance[]) {
  return [...balances]
    .filter(({ leaveType }) => !/maternity|paternity|unpaid/i.test(leaveType.name))
    .sort((a, b) => {
      const availableA = a.leaveType.isUnlimited ? Number.POSITIVE_INFINITY : a.available;
      const availableB = b.leaveType.isUnlimited ? Number.POSITIVE_INFINITY : b.available;
      if (availableA === availableB) return 0;
      return availableB > availableA ? 1 : -1;
    })
    .slice(0, 3);
}

export function getCalendarBadge(dateStr?: string | null) {
  const fallback = { month: "OCT", day: "01", weekday: "MON" };
  if (!dateStr) return fallback;
  const date = parseLocalDate(dateStr);
  if (isNaN(date.getTime())) return fallback;
  const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEPT", "OCT", "NOV", "DEC"];
  const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  return {
    month: monthNames[date.getMonth()],
    day: String(date.getDate()).padStart(2, "0"),
    weekday: dayNames[date.getDay()],
  };
}

export function getRelativeLeaveStatus(fromDateStr?: string, toDateStr?: string): string {
  if (!fromDateStr) return "";
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const from = midnight(parseLocalDate(fromDateStr));
  const to = midnight(parseLocalDate(toDateStr || fromDateStr));
  const now = midnight(new Date());
  const msPerDay = 1000 * 60 * 60 * 24;
  const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

  if (now > to) return `Leave ended ${plural(Math.round((now - to) / msPerDay))} ago`;
  if (now < from) return `Leave starts in ${plural(Math.round((from - now) / msPerDay))}`;
  return "Leave is currently ongoing";
}

export function calculateDaysText(fromDate: string, toDate: string) {
  if (!fromDate || !toDate) return "0 days";
  const from = new Date(fromDate);
  const to = new Date(toDate);
  if (isNaN(from.getTime()) || isNaN(to.getTime()) || to < from) return "0 days";
  const count = Math.ceil(Math.abs(to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return count === 1 ? "1 day" : `${count} days`;
}

export function buildAvailableLeaveTypes(balances: LeaveBalance[], types: LeaveType[]) {
  if (balances.length > 0) {
    return balances.map((b) => ({
      id: b.leaveType.id,
      name: b.leaveType.name,
      available: b.leaveType.isUnlimited ? "∞ available" : `${b.available} days available`,
    }));
  }
  if (types.length > 0) {
    return types.map((t) => ({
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
}

// Merges live balances into the six standard cards; types with no balance render the empty state.
export function buildBalanceCards(balances: LeaveBalance[], types: LeaveType[]): BalanceCard[] {
  const liveMap = new Map<string, LeaveBalance>();
  for (const b of balances) liveMap.set(normalizeName(b.leaveType.name), b);
  const matchedLiveIds = new Set<string>();

  const cards = DEFAULT_LEAVE_CARDS.map<BalanceCard>((def, idx) => {
    const norm = normalizeName(def.name);
    const live =
      liveMap.get(norm) ||
      (norm.includes("compoff")
        ? Array.from(liveMap.values()).find((b) => normalizeName(b.leaveType.name).includes("compoff"))
        : undefined);
    const liveType = types.find((t) => normalizeName(t.name) === norm);
    const hideAccrued = def.isCompOff || def.name === "Unpaid Leave";

    if (live) {
      matchedLiveIds.add(live.id);
      const isUnlimited = live.leaveType.isUnlimited || !!def.isUnlimited;
      const total = live.available + live.used;
      return {
        id: live.id,
        name: live.leaveType.name,
        ringColor: def.ringColor,
        trackColor: TRACK_COLOR,
        available: isUnlimited ? "∞" : days(live.available),
        availableValue: isUnlimited ? "∞ Days" : `${live.available} Day${live.available === 1 ? "" : "s"}`,
        consumed: days(live.used),
        accruedSoFar: hideAccrued ? undefined : days(live.accruedSoFar),
        annualQuota: isUnlimited ? "∞" : days(live.annualQuota),
        ratio: isUnlimited ? (live.used > 0 ? 0.8 : 1) : total > 0 ? live.available / total : 1,
        isEmpty: !(def.isUnlimited || live.available > 0 || live.used > 0),
        isUnlimited,
        showAnnualQuotaOnBottomLeft: def.showAnnualQuotaOnBottomLeft,
        accrualPolicy: `${live.leaveType.accrual} Accrual`,
      };
    }

    const annualQuota = liveType
      ? liveType.isUnlimited ? "∞" : days(liveType.annualQuota)
      : def.defaultAnnualQuota;
    return {
      id: `empty-${idx}-${def.name}`,
      name: def.name,
      ringColor: def.ringColor,
      trackColor: TRACK_COLOR,
      available: def.isUnlimited ? "∞" : "0 day",
      availableValue: def.isUnlimited ? "∞ Days" : "0 Days",
      consumed: "0 day",
      accruedSoFar: hideAccrued ? undefined : "0 day",
      annualQuota,
      ratio: def.isUnlimited ? 1 : 0,
      isEmpty: !def.isUnlimited, // Unlimited leave stays available before first use
      isUnlimited: !!def.isUnlimited,
      showAnnualQuotaOnBottomLeft: def.showAnnualQuotaOnBottomLeft,
      accrualPolicy: def.defaultAccrual,
    };
  });

  for (const b of balances) {
    if (matchedLiveIds.has(b.id) || isOtherLeaveType(b.leaveType.name)) continue;
    const isUnlimited = b.leaveType.isUnlimited;
    const hasData = b.available > 0 || b.used > 0;
    cards.push({
      id: b.id,
      name: b.leaveType.name,
      ringColor: RING_COLORS[cards.length % RING_COLORS.length],
      trackColor: TRACK_COLOR,
      available: isUnlimited ? (hasData ? "∞" : "0 day") : days(b.available),
      availableValue: isUnlimited ? "∞ Days" : `${b.available} Days`,
      consumed: days(b.used),
      accruedSoFar: days(b.accruedSoFar),
      annualQuota: isUnlimited ? "0 day" : days(b.annualQuota),
      ratio: isUnlimited
        ? b.used > 0 ? 0.8 : 1
        : b.available + b.used > 0 ? b.available / (b.available + b.used) : 1,
      isEmpty: !hasData,
      isUnlimited,
      showAnnualQuotaOnBottomLeft: false,
      accrualPolicy: `${b.leaveType.accrual} Accrual`,
    });
  }
  return cards;
}

export function otherLeaveTypeNames(types: LeaveType[], cards: BalanceCard[], gender?: Gender | null) {
  if (types.length > 0) {
    const shown = new Set(cards.map((c) => normalizeName(c.name)));
    const remaining = types.filter((t) => !shown.has(normalizeName(t.name))).map((t) => t.name);
    if (remaining.length > 0) return remaining.join(", ");
  }
  const names = ["Bereavement Leave", "Birthday Leave", "Floater Leave"];
  if (gender === "MALE") names.push("Paternity Leave");
  if (gender === "FEMALE") names.push("Maternity Leave");
  return names.join(", ");
}

// Counts approved leave days (half days as 0.5) per bucket, walking each request's UTC date range.
function countApprovedDays(requests: LeaveRequest[], bucket: (d: Date) => number, size: number) {
  const counts = new Array<number>(size).fill(0);
  for (const req of requests) {
    if (req.status !== "APPROVED") continue;
    const curr = new Date(req.fromDate);
    const end = new Date(req.toDate);
    while (curr <= end) {
      counts[bucket(curr)] += req.halfDay ? 0.5 : 1;
      curr.setUTCDate(curr.getUTCDate() + 1);
    }
  }
  return counts;
}

export function weeklyLeaveCounts(requests: LeaveRequest[]) {
  // getUTCDay: 0 = Sunday, so shift to Monday-first
  return countApprovedDays(requests, (d) => (d.getUTCDay() + 6) % 7, 7);
}

export function monthlyLeaveCounts(requests: LeaveRequest[]) {
  return countApprovedDays(requests, (d) => d.getUTCMonth(), 12);
}
