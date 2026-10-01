"use client";

import Link from "next/link";
import PageHeader from "@/components/common/PageHeader";
import { Activity, ArrowUpRight, CalendarDays, Users, UserCheck, UserRoundCheck } from "lucide-react";
import { useMe } from "@/hooks/useMe";
import { useDashboardStats } from "@/hooks/useDashboardStats";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Present measured data as an open metric rail instead of boxed stat cards.
function Metric({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="min-w-0 py-5 sm:px-5 sm:first:pl-0 sm:last:pr-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase text-muted-foreground">{label}</p>
        <Icon className="size-4 text-primary" />
      </div>
      <p className="mt-3 text-4xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

// Keep the dashboard focused on the existing employee statistics and activity summaries.
export default function DashboardPage() {
  const { data: me } = useMe();
  const { data, isLoading, isError } = useDashboardStats();

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Dashboard"
        description={`Welcome back${me?.email ? `, ${me.email}` : ""}. Here is your organization at a glance.`}
      />

      {isLoading && <p role="status" className="border-l-2 border-primary py-3 pl-4 text-sm text-muted-foreground">Loading dashboard...</p>}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load dashboard data.</p>}

      {data && (
        <div className="space-y-9">
          <section aria-label="Employee metrics">
            <div className="grid divide-y border-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <Metric label="Total employees" value={data.totalEmployees} icon={Users} />
              <Metric label="Active" value={data.activeEmployees} icon={UserCheck} />
              <Metric label="On notice" value={data.onNoticeEmployees} icon={UserRoundCheck} />
            </div>
            <div className="flex flex-col gap-3 border-b py-4 sm:flex-row sm:items-center">
              <span className="shrink-0 text-xs font-semibold uppercase text-muted-foreground">In development</span>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {["Attendance", "Leave", "Approvals"].map((label) => (
                  <span key={label} className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-accent" />{label}</span>
                ))}
              </div>
            </div>
          </section>

          <div className="grid gap-10 xl:grid-cols-2 xl:gap-14">
            <section className="min-w-0">
              <div className="flex items-center justify-between gap-4 border-b pb-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><Activity className="size-4 text-primary" />New joiners</h2>
                <span className="text-xs text-muted-foreground">Last 30 days</span>
              </div>
              <div className="divide-y">
                {data.newJoiners.length === 0 && (
                  <p className="py-5 text-sm text-muted-foreground">No new joiners in the last 30 days.</p>
                )}
                {data.newJoiners.map((j) => (
                  <Link
                    key={j.id}
                    href={`/employees/${j.id}`}
                    className="group flex items-center gap-3 py-4 transition-colors hover:text-primary"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                      {j.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{j.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">{j.department}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">{j.joinedAt}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="min-w-0">
              <div className="flex items-center justify-between gap-4 border-b pb-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays className="size-4 text-primary" />Upcoming birthdays</h2>
                <span className="text-xs text-muted-foreground">Next 30 days</span>
              </div>
              <div className="divide-y">
                {data.upcomingBirthdays.length === 0 && (
                  <p className="py-5 text-sm text-muted-foreground">No birthdays in the next 30 days.</p>
                )}
                {data.upcomingBirthdays.map((b) => (
                  <div key={b.id} className="flex items-center gap-3 py-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent text-xs font-semibold text-accent-foreground">
                      {MONTHS[b.month - 1].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{b.name}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">{MONTHS[b.month - 1]} {b.day}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}