"use client";

import { useState } from "react";
import { Cake, ChevronDown, ChevronUp, PartyPopper, Users } from "lucide-react";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DashboardStats } from "@/hooks/dashboard/useDashboardStats";
import {
  MilestoneEmployeeGrid,
  type MilestoneEmployee,
} from "./MilestoneEmployeeCard";

const DAY_MS = 24 * 60 * 60 * 1000;

function dateTimestamp(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function occurrenceDate(month: number, day: number, today: string) {
  const [todayYear] = today.split("-").map(Number);
  const todayTimestamp = dateTimestamp(today);
  let year = todayYear;
  let occurrence = Date.UTC(year, month - 1, day);
  if (occurrence < todayTimestamp) {
    year += 1;
    occurrence = Date.UTC(year, month - 1, day);
  }
  return {
    date: new Date(year, month - 1, day, 12),
    daysUntil: Math.round((occurrence - todayTimestamp) / DAY_MS),
  };
}

function eventDateLabel(date: Date, options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "long" }) {
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

function birthdayMilestone(birthday: DashboardStats["upcomingBirthdays"][number], today: string): MilestoneEmployee {
  const { date, daysUntil } = occurrenceDate(birthday.month, birthday.day, today);
  const isToday = daysUntil === 0;
  const dateLabel = isToday ? "Wish" : daysUntil === 1 ? "Tomorrow" : eventDateLabel(date);
  const event = isToday ? "has a birthday today" : `has a birthday on ${eventDateLabel(date)}`;
  return {
    id: birthday.id,
    name: birthday.name,
    dateLabel,
    tooltipText: `${birthday.name} ${event}`,
    showWish: isToday,
  };
}

function anniversaryMilestone(
  anniversary: DashboardStats["upcomingAnniversaries"][number],
  today: string,
): MilestoneEmployee {
  const { date, daysUntil } = occurrenceDate(anniversary.month, anniversary.day, today);
  const isToday = daysUntil === 0;
  const duration = `${anniversary.years} ${anniversary.years === 1 ? "year" : "years"}`;
  const dateLabel = isToday ? "Wish" : daysUntil === 1 ? "Tomorrow" : eventDateLabel(date);
  const event = isToday
    ? `is celebrating ${duration} of service today`
    : `will celebrate ${duration} of service on ${eventDateLabel(date)}`;
  return {
    id: anniversary.id,
    name: anniversary.name,
    dateLabel,
    tooltipText: `${anniversary.name} ${event}`,
    showWish: isToday,
  };
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function joinerMilestone(joiner: DashboardStats["newJoiners"][number], today: string): MilestoneEmployee {
  const joinedAt = parseDate(joiner.joinedAt);
  const daysAgo = Math.round((dateTimestamp(today) - dateTimestamp(joiner.joinedAt)) / DAY_MS);
  const tooltipDate = eventDateLabel(joinedAt, { day: "2-digit", month: "short", year: "numeric" });
  const dateLabel = daysAgo === 0
    ? "Today"
    : daysAgo === 1
      ? "Yesterday"
      : eventDateLabel(joinedAt);
  return {
    id: joiner.id,
    name: joiner.name,
    dateLabel,
    tooltipText: `${joiner.name} joined on ${tooltipDate}`,
  };
}

function MilestoneSection({
  title,
  employees,
  emptyMessage,
  isLoading,
  isError,
  emptyIllustration = false,
}: {
  title: string;
  employees: MilestoneEmployee[];
  emptyMessage: string;
  isLoading: boolean;
  isError: boolean;
  emptyIllustration?: boolean;
}) {
  return (
    <section>
      <h3 className="dashboard-heading text-sm font-medium">{title}</h3>
      {isLoading && <ListSkeleton label={`Loading ${title.toLowerCase()}`} rows={2} className="mt-3" />}
      {!isLoading && !isError && employees.length === 0 && (
        <div className={`dashboard-muted mt-3 text-sm ${emptyIllustration ? "flex min-h-28 flex-col items-center justify-center gap-2 text-center" : ""}`}>
          {emptyIllustration && <PartyPopper aria-hidden="true" className="app-theme-accent size-9" />}
          <p>{emptyMessage}</p>
        </div>
      )}
      {!isLoading && !isError && employees.length > 0 && (
        <div className="mt-4">
          <MilestoneEmployeeGrid employees={employees} />
        </div>
      )}
    </section>
  );
}

export default function EmployeeMilestones({
  data,
  isLoading,
  isError,
}: {
  data: DashboardStats | undefined;
  isLoading: boolean;
  isError: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const birthdays = data?.upcomingBirthdays.map((birthday) => birthdayMilestone(birthday, data.today)) ?? [];
  const anniversaries = data?.upcomingAnniversaries.map((anniversary) => anniversaryMilestone(anniversary, data.today)) ?? [];
  const joiners = data?.newJoiners.map((joiner) => joinerMilestone(joiner, data.today)) ?? [];
  const birthdayToday = birthdays.filter((birthday) => birthday.showWish);
  const upcomingBirthdays = birthdays.filter((birthday) => !birthday.showWish);
  const anniversariesToday = anniversaries.filter((anniversary) => anniversary.showWish);
  const upcomingAnniversaries = anniversaries.filter((anniversary) => !anniversary.showWish);
  const todayJoiners = joiners.filter((joiner) => joiner.dateLabel === "Today");
  const recentJoiners = joiners.filter((joiner) => joiner.dateLabel !== "Today");

  return (
    <Tabs defaultValue="birthdays" className="dashboard-card app-theme-border flex flex-col gap-0 overflow-hidden rounded-md border">
      <div className="app-theme-divider flex items-center border-b px-3">
        <TabsList aria-label="Employee milestones" className="min-w-0 flex-1 flex-wrap justify-start gap-x-5 gap-y-1 bg-transparent p-0">
          <TabsTrigger
            value="birthdays"
            className="dashboard-tab-trigger app-theme-accent flex items-center gap-2 border-b-2 border-transparent px-1 py-3 text-sm font-medium text-[var(--shell-muted)] data-[state=active]:border-current data-[state=active]:text-[var(--theme-accent-text)]"
          >
            <Cake aria-hidden="true" className="size-4 text-destructive" />
            {birthdayToday.length} Birthdays
          </TabsTrigger>
          <TabsTrigger
            value="anniversaries"
            className="dashboard-tab-trigger app-theme-accent flex items-center gap-2 border-b-2 border-transparent px-1 py-3 text-sm font-medium text-[var(--shell-muted)] data-[state=active]:border-current data-[state=active]:text-[var(--theme-accent-text)]"
          >
            <PartyPopper aria-hidden="true" className="size-4 text-primary" />
            {anniversariesToday.length} Work Anniversaries
          </TabsTrigger>
          <TabsTrigger
            value="joiners"
            className="dashboard-tab-trigger app-theme-accent flex items-center gap-2 border-b-2 border-transparent px-1 py-3 text-sm font-medium text-[var(--shell-muted)] data-[state=active]:border-current data-[state=active]:text-[var(--theme-accent-text)]"
          >
            <Users aria-hidden="true" className="size-4 text-chart-4" />
            {todayJoiners.length} New joinees
          </TabsTrigger>
        </TabsList>
        <button
          type="button"
          aria-label={expanded ? "Collapse employee milestones" : "Expand employee milestones"}
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="dashboard-muted ml-2 grid size-8 shrink-0 place-items-center rounded-md hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {expanded ? <ChevronUp aria-hidden="true" className="size-4" /> : <ChevronDown aria-hidden="true" className="size-4" />}
        </button>
      </div>

      {expanded && (
        <>
          <TabsContent value="birthdays" className="space-y-7 p-4 sm:p-5">
            <MilestoneSection
              title="Birthdays today"
              employees={birthdayToday}
              emptyMessage="No birthdays today."
              isLoading={isLoading}
              isError={isError}
            />
            <MilestoneSection
              title="Upcoming Birthdays"
              employees={upcomingBirthdays}
              emptyMessage="No upcoming birthdays."
              isLoading={isLoading}
              isError={isError}
            />
          </TabsContent>
          <TabsContent value="anniversaries" className="space-y-7 p-4 sm:p-5">
            <MilestoneSection
              title="Work Anniversaries today"
              employees={anniversariesToday}
              emptyMessage="No work anniversaries today."
              isLoading={isLoading}
              isError={isError}
            />
            <MilestoneSection
              title="Upcoming Work Anniversaries"
              employees={upcomingAnniversaries}
              emptyMessage="No upcoming work anniversaries."
              isLoading={isLoading}
              isError={isError}
            />
          </TabsContent>
          <TabsContent value="joiners" className="space-y-7 p-4 sm:p-5">
            <MilestoneSection
              title="New joinees today"
              employees={todayJoiners}
              emptyMessage="No new joinees today."
              isLoading={isLoading}
              isError={isError}
              emptyIllustration
            />
            <MilestoneSection
              title="Recent joinees"
              employees={recentJoiners}
              emptyMessage="No new joiners in the last 30 days."
              isLoading={isLoading}
              isError={isError}
            />
          </TabsContent>
        </>
      )}
    </Tabs>
  );
}
