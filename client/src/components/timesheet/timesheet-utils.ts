export const routeForTab = (id: string) => `/me/timesheet/${id}?fromTimesheet=false`;

export { displayDate } from "@/lib/timesheet";

export const personName = (person: { firstName: string; lastName?: string }) =>
  [person.firstName, person.lastName].filter(Boolean).join(" ");

export const cellKey = (taskId: string, date: string) => `${taskId}|${date}`;

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const panelClass = "rounded-xl border border-border bg-card";
export const buttonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50";
export const primaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50";
