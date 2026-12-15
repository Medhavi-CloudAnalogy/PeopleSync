export type ThemeColor = "purple" | "blue" | "pink" | "green" | "orange";
export type DateFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";

export const THEME_COLORS: { id: ThemeColor; label: string; swatch: string }[] = [
  { id: "purple", label: "Purple", swatch: "#6844b5" },
  { id: "blue", label: "Blue", swatch: "#0968bd" },
  { id: "pink", label: "Pink", swatch: "#c04f83" },
  { id: "green", label: "Green", swatch: "#4b9a70" },
  { id: "orange", label: "Orange", swatch: "#e39332" },
];

export const DATE_FORMATS: DateFormat[] = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];
export const THEME_COLOR_EVENT = "peoplesync-theme-color";
export const DISPLAY_MODE_EVENT = "peoplesync-display-mode";
export const DATE_FORMAT_EVENT = "peoplesync-date-format";
export const THEME_COLOR_KEY = "peoplesync-accent-color";
export const DISPLAY_MODE_KEY = "peoplesync-theme";
export const DATE_FORMAT_KEY = "peoplesync-date-format";
export const LANGUAGE_KEY = "peoplesync-language";
export const DEFAULT_DATE_FORMAT: DateFormat = "DD/MM/YYYY";

export function getThemeColor(): ThemeColor {
  try {
    const saved = window.localStorage.getItem(THEME_COLOR_KEY);
    return THEME_COLORS.find(({ id }) => id === saved)?.id ?? "blue";
  } catch {
    return "blue";
  }
}

export function getDateFormat(): DateFormat {
  try {
    const saved = window.localStorage.getItem(DATE_FORMAT_KEY);
    return DATE_FORMATS.find((format) => format === saved) ?? DEFAULT_DATE_FORMAT;
  } catch {
    return DEFAULT_DATE_FORMAT;
  }
}

export function formatUserDate(
  value: string | Date,
  options: { weekday?: Intl.DateTimeFormatOptions["weekday"]; timeZone?: string } = {},
) {
  let date: Date;
  let year: number;
  let month: number;
  let day: number;

  if (typeof value === "string") {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      year = Number(dateOnly[1]);
      month = Number(dateOnly[2]);
      day = Number(dateOnly[3]);
      date = new Date(Date.UTC(year, month - 1, day, 12));
    } else {
      date = new Date(value);
      if (Number.isNaN(date.getTime())) return value;
      const parts = options.timeZone
        ? new Intl.DateTimeFormat("en-CA", {
            timeZone: options.timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).formatToParts(date)
        : null;
      year = Number(parts?.find(({ type }) => type === "year")?.value ?? date.getFullYear());
      month = Number(parts?.find(({ type }) => type === "month")?.value ?? date.getMonth() + 1);
      day = Number(parts?.find(({ type }) => type === "day")?.value ?? date.getDate());
    }
  } else {
    date = value;
    if (Number.isNaN(date.getTime())) return String(value);
    const parts = options.timeZone
      ? new Intl.DateTimeFormat("en-CA", {
          timeZone: options.timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).formatToParts(date)
      : null;
    year = Number(parts?.find(({ type }) => type === "year")?.value ?? date.getFullYear());
    month = Number(parts?.find(({ type }) => type === "month")?.value ?? date.getMonth() + 1);
    day = Number(parts?.find(({ type }) => type === "day")?.value ?? date.getDate());
  }

  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  const yyyy = String(year).padStart(4, "0");
  const format = getDateFormat();
  const formatted = format === "MM/DD/YYYY"
    ? `${mm}/${dd}/${yyyy}`
    : format === "YYYY-MM-DD"
      ? `${yyyy}-${mm}-${dd}`
      : `${dd}/${mm}/${yyyy}`;
  if (!options.weekday) return formatted;
  const weekday = new Intl.DateTimeFormat("en", {
    weekday: options.weekday,
    ...(options.timeZone && { timeZone: options.timeZone }),
  }).format(date);
  return `${weekday}, ${formatted}`;
}

export function formatUserDateTime(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const time = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date);
  return `${formatUserDate(date)} ${time}`;
}

export function subscribeDateFormat(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(DATE_FORMAT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DATE_FORMAT_EVENT, onChange);
  };
}

export function saveDateFormat(format: DateFormat) {
  window.localStorage.setItem(DATE_FORMAT_KEY, format);
  window.dispatchEvent(new Event(DATE_FORMAT_EVENT));
}

export function saveThemeColor(color: ThemeColor) {
  window.localStorage.setItem(THEME_COLOR_KEY, color);
  document.documentElement.dataset.themeColor = color;
  window.dispatchEvent(new Event(THEME_COLOR_EVENT));
}

export function saveDisplayMode(isDark: boolean) {
  window.localStorage.setItem(DISPLAY_MODE_KEY, isDark ? "dark" : "light");
  document.documentElement.classList.toggle("dark", isDark);
  window.dispatchEvent(new Event(DISPLAY_MODE_EVENT));
}
