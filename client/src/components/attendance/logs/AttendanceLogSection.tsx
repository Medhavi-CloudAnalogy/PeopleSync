"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import type { RegularizeTarget } from "@/components/attendance/RegularizeDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMyAttendanceLog } from "@/hooks/attendance/useAttendanceLog";
import { dateLabel, periodRange, type Period } from "@/lib/attendance-log";
import { AttendanceCalendar } from "./AttendanceCalendar";
import { AttendanceLogRow } from "./AttendanceLogRow";
import { AttendanceRequests } from "./AttendanceRequests";

const PERIODS = [
  ["LAST_30_DAYS", "30 Days"],
  ["THIS_MONTH", "This Month"],
  ["LAST_WEEK", "Last Week"],
] as const;
const PERIOD_TITLE: Record<string, string> = { THIS_MONTH: "This Month", LAST_WEEK: "Last Week" };
const TABS = [
  { key: "log", label: "Attendance Log" },
  { key: "calendar", label: "Calendar" },
  { key: "requests", label: "Attendance Requests" },
] as const;
type AttendanceTab = (typeof TABS)[number]["key"];

function MessageRow({ text, tone }: { text: string; tone?: "error" }) {
  return (
    <TableRow>
      <TableCell colSpan={7} className={`px-4 py-10 text-center ${tone === "error" ? "text-destructive" : "text-muted-foreground"}`}>
        {text}
      </TableCell>
    </TableRow>
  );
}

export function AttendanceLogSection({
  today,
  onRegularize,
}: {
  today: string;
  onRegularize: (target: RegularizeTarget) => void;
}) {
  const [activeTab, setActiveTab] = useState<AttendanceTab>("log");

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const activeIndex = TABS.findIndex((tab) => tab.key === activeTab);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (activeIndex + 1) % TABS.length;
    if (event.key === "ArrowLeft") nextIndex = (activeIndex - 1 + TABS.length) % TABS.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      const tab = TABS[nextIndex];
      setActiveTab(tab.key);
      document.getElementById(`attendance-tab-${tab.key}`)?.focus();
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Logs &amp; Requests</h2>
      <div
        role="tablist"
        aria-label="Attendance logs and requests"
        onKeyDown={handleTabKeyDown}
        className="flex overflow-x-auto border-b border-border"
      >
        {TABS.map((tab) => (
          <button
            key={tab.key}
            id={`attendance-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            aria-controls={`attendance-panel-${tab.key}`}
            tabIndex={activeTab === tab.key ? 0 : -1}
            onClick={() => setActiveTab(tab.key)}
            className={`shrink-0 border-b-2 px-4 py-3 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === tab.key
                ? "border-primary bg-primary/10 text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="attendance-panel-log" role="tabpanel" aria-labelledby="attendance-tab-log" hidden={activeTab !== "log"}>
        <AttendanceLogPanel today={today} active={activeTab === "log"} onRegularize={onRegularize} />
      </div>
      <div id="attendance-panel-calendar" role="tabpanel" aria-labelledby="attendance-tab-calendar" hidden={activeTab !== "calendar"}>
        <AttendanceCalendar today={today} active={activeTab === "calendar"} />
      </div>
      <div id="attendance-panel-requests" role="tabpanel" aria-labelledby="attendance-tab-requests" hidden={activeTab !== "requests"}>
        <AttendanceRequests active={activeTab === "requests"} />
      </div>
    </section>
  );
}

function AttendanceLogPanel({
  today,
  active,
  onRegularize,
}: {
  today: string;
  active: boolean;
  onRegularize: (target: RegularizeTarget) => void;
}) {
  const [period, setPeriod] = useState<Period>("LAST_30_DAYS");
  const [openDate, setOpenDate] = useState<string | null>(null);
  const range = periodRange(period, today);
  const { data: log, isLoading, isError, error } = useMyAttendanceLog(range.from, range.to, active);

  useEffect(() => {
    if (!openDate) return;
    const close = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-log-details]")) setOpenDate(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [openDate]);

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div className="font-medium">
          {PERIOD_TITLE[period] ?? "Last 30 Days"}
          <span className="sr-only">{dateLabel(range.from)} – {dateLabel(range.to)}</span>
        </div>
        <div className="flex rounded-md border p-1">
          {PERIODS.map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={period === value ? "default" : "ghost"}
              onClick={() => setPeriod(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-[980px] border-collapse text-left text-sm">
          <TableHeader className="bg-muted/70 text-xs uppercase tracking-wide text-muted-foreground">
            <TableRow>
              <TableHead className="px-4 py-3 font-medium">Date</TableHead>
              <TableHead className="w-[20%] px-4 py-3 font-medium">Attendance visual</TableHead>
              <TableHead className="px-4 py-3 font-medium">Effective hours</TableHead>
              <TableHead className="px-4 py-3 font-medium">Break taken</TableHead>
              <TableHead className="px-4 py-3 font-medium">Gross hours</TableHead>
              <TableHead className="px-4 py-3 font-medium">Arrival</TableHead>
              <TableHead className="px-4 py-3 font-medium">Log</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {isLoading && <MessageRow text="Loading attendance logs..." />}
            {isError && <MessageRow tone="error" text={error instanceof Error ? error.message : "Could not load attendance logs."} />}
            {!isLoading && !isError && log?.length === 0 && (
              <MessageRow text="No attendance records found for this date range." />
            )}
            {!isLoading && !isError && log?.map((day, index) => (
              <AttendanceLogRow
                key={day.date}
                day={day}
                index={index}
                today={today}
                open={openDate === day.date}
                onToggle={() => setOpenDate((date) => (date === day.date ? null : day.date))}
                onRegularize={(target) => {
                  setOpenDate(null);
                  onRegularize(target);
                }}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
