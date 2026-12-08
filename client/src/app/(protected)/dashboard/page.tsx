"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  Gift,
  Inbox,
  Megaphone,
  MessageSquareText,
  PartyPopper,
  PenLine,
  Plus,
  Send,
  Users,
  Vote,
} from "lucide-react";
import { useMe } from "@/hooks/auth/useMe";
import { useDashboardStats } from "@/hooks/dashboard/useDashboardStats";
import { useMyLeaveBalances, useOnLeaveToday } from "@/hooks/leave/useLeave";
import InfinitePostFeed from "@/components/dashboard/InfinitePostFeed";
import EmployeeMilestones from "@/components/dashboard/EmployeeMilestones";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";

function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const date = now
    ? new Intl.DateTimeFormat(undefined, { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(now)
    : " ";
  const clock = now
    ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hour12: true }).formatToParts(now)
    : [];
  const hour = clock.find((part) => part.type === "hour")?.value ?? "--";
  const minute = clock.find((part) => part.type === "minute")?.value ?? "--";
  const period = clock.find((part) => part.type === "dayPeriod")?.value ?? "";
  const seconds = now ? new Intl.DateTimeFormat(undefined, { second: "2-digit" }).format(now) : "--";

  return (
    <section className="dashboard-clock app-theme-border relative overflow-hidden rounded-md border p-4 sm:p-5">
      <div aria-hidden="true" className="dashboard-clock-orb pointer-events-none absolute -right-10 -top-12 size-36 rounded-full" />
      <div className="relative flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Time Today - {date}</h2>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-wider opacity-80">Current time</p>
        </div>
        <Clock3 className="size-5 shrink-0 opacity-80" />
      </div>
      <div className="relative mt-1 flex items-baseline gap-1">
        <span className="text-4xl font-medium tabular-nums tracking-tight sm:text-[42px]">
          {hour}:{minute}
        </span>
        <span className="text-xs font-medium tabular-nums opacity-90">{seconds} {period}</span>
      </div>
    </section>
  );
}

function QuickCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Inbox;
  children: React.ReactNode;
}) {
  return (
    <section className="dashboard-card app-theme-border min-w-0 rounded-md border p-4 sm:p-5">
      <h2 className="dashboard-heading flex items-center gap-2 text-sm font-semibold">
        <Icon className="app-theme-accent size-4" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function DashboardPage() {
  const { data: me } = useMe();
  const { data, isLoading, isError } = useDashboardStats();
  const {
    data: onLeave,
    isLoading: isOnLeaveLoading,
    isError: isOnLeaveError,
  } = useOnLeaveToday();
  const {
    data: balances,
    isLoading: isBalancesLoading,
    isError: isBalancesError,
  } = useMyLeaveBalances();
  const topBalances = ["marriage", "earned", "sick"].flatMap((keyword) => {
    const match = balances?.find((b) => b.leaveType.name.toLowerCase().includes(keyword));
    return match ? [match] : [];
  });
  const displayName = me?.email?.split("@")[0]?.replace(/[._-]/g, " ") ?? "there";
  const greetingName = displayName.replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <div className="space-y-5 px-4 py-4 sm:px-6 lg:px-7">
      <section className="dashboard-welcome relative flex min-h-[100px] items-center overflow-hidden rounded-md px-5 py-5 sm:min-h-[112px] sm:px-8">
        <div aria-hidden="true" className="dashboard-welcome-pattern pointer-events-none absolute inset-0" />
        <div className="relative">
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-white/75">PeopleSync workspace</p>
          <h1 className="mt-1 text-xl font-semibold text-white sm:text-2xl">Welcome {greetingName}!</h1>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.18fr)]">
        <section aria-labelledby="quick-access-title" className="space-y-3">
          <h2 id="quick-access-title" className="dashboard-heading text-base font-semibold">Quick Access</h2>
          <LiveClock />
          <QuickCard title="Inbox" icon={Inbox}>
            <div className="mt-3 flex items-center gap-4">
              <div className="dashboard-empty-art grid size-[68px] shrink-0 place-items-center rounded-xl">
                <Check className="size-8" />
              </div>
              <div>
                <p className="dashboard-primary-text text-sm font-medium">
                  {isLoading
                    ? "Loading pending actions..."
                    : isError
                      ? "Pending actions unavailable"
                      : data?.pendingApprovals
                        ? `${data.pendingApprovals} pending action${data.pendingApprovals === 1 ? "" : "s"}`
                        : "Good job!"}
                </p>
                <p className="dashboard-muted mt-1 text-xs">
                  {!isLoading && !isError && data?.pendingApprovals
                    ? "Requests are waiting for your review"
                    : !isLoading && !isError
                      ? "You have no pending actions"
                      : ""}
                </p>
              </div>
            </div>
          </QuickCard>
          <section className="dashboard-holiday relative flex min-h-[122px] items-center justify-between overflow-hidden rounded-md px-5 py-4">
            <div className="relative">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Gift className="size-4" />
                Holidays
              </div>
              <h3 className="mt-2 text-2xl font-semibold">Upcoming</h3>
              <p className="mt-1 text-xs opacity-90">Holiday calendar coming soon</p>
            </div>
            <PartyPopper aria-hidden="true" className="size-14 opacity-40 sm:size-16" />
          </section>
          <QuickCard title="On Leave Today" icon={CalendarDays}>
            {isOnLeaveLoading && <ListSkeleton label="Loading leave updates" rows={3} className="mt-3" />}
            {isOnLeaveError && <p role="alert" className="mt-3 text-sm text-destructive">Could not load leave updates.</p>}
            {!isOnLeaveLoading && !isOnLeaveError && onLeave?.length === 0 && (
              <p className="dashboard-muted mt-3 text-sm">No employees are on leave today.</p>
            )}
            {onLeave && onLeave.length > 0 && (
              <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                {onLeave.map(({ employee, leaveType, halfDay }) => (
                  <li key={employee.id} className="dashboard-primary-text flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">{employee.firstName} {employee.lastName}</span>
                    <span className="dashboard-muted shrink-0 text-xs">
                      {leaveType}{halfDay ? ` · ${halfDay === "FIRST_HALF" ? "First half" : "Second half"}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </QuickCard>
          <QuickCard title="Present Today" icon={Users}>
            {isLoading && <ListSkeleton label="Loading attendance" rows={3} className="mt-3" />}
            {isError && <p role="alert" className="mt-3 text-sm text-destructive">Could not load attendance.</p>}
            {!isLoading && !isError && (
              <p className="dashboard-primary-text mt-3 text-2xl font-semibold">{data?.presentToday ?? 0}</p>
            )}
          </QuickCard>
          <QuickCard title="Leave Balances" icon={CalendarDays}>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-1 justify-between gap-2">
                {isBalancesLoading && <ListSkeleton label="Loading leave balances" rows={3} className="" />}
                {isBalancesError && <p role="alert" className="text-sm text-destructive">Could not load leave balances.</p>}
                {!isBalancesLoading && !isBalancesError && topBalances.length === 0 && (
                  <p className="dashboard-muted text-sm">No leave balances available.</p>
                )}
                {topBalances.map((balance) => {
                  const { isUnlimited } = balance.leaveType;
                  const ratio = balance.annualQuota > 0 ? Math.min(1, Math.max(0, balance.available / balance.annualQuota)) : balance.available > 0 ? 1 : 0;
                  const days = isUnlimited ? "∞" : String(Number(balance.available.toFixed(2)));
                  return (
                    <div key={balance.id} className="min-w-0 text-center">
                      <div
                        className="dashboard-balance-ring mx-auto grid size-[68px] place-items-center rounded-full p-[6px]"
                        style={{ "--balance-deg": `${isUnlimited ? 360 : ratio * 360}deg` } as React.CSSProperties}
                      >
                        <span className="dashboard-card grid size-full place-items-center rounded-full text-center text-xs font-medium leading-tight">
                          {days}<br />{!isUnlimited && balance.available === 1 ? "Day" : "Days"}
                        </span>
                      </div>
                      <p className="dashboard-muted mt-1 max-w-[92px] truncate text-[10px] uppercase tracking-wide">{balance.leaveType.name}</p>
                    </div>
                  );
                })}
              </div>
              <div className="flex shrink-0 flex-col gap-2 text-sm">
                <Link href="/me/leave?apply=1" className="dashboard-action-link text-left">Request Leave</Link>
                <Link href="/me/leave" className="dashboard-action-link text-left">View All Balances</Link>
              </div>
            </div>
          </QuickCard>
          <QuickCard title="Working Remotely" icon={Send}>
            <div className="mt-5">
              <p className="dashboard-primary-text text-base">Everyone is at office!</p>
              <p className="dashboard-muted mt-1 text-sm">No one is working remotely today.</p>
            </div>
          </QuickCard>
          <section className="dashboard-quick-links flex min-h-[156px] flex-col justify-between rounded-md p-5">
            <h2 className="text-base font-semibold">Quick Links</h2>
            <p className="text-lg font-medium">No Quick Links are added</p>
            <button type="button" disabled className="sr-only" aria-label="Manage quick links (coming soon)" />
          </section>
          <QuickCard title="Feedbacks Received" icon={MessageSquareText}>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="dashboard-primary-text text-sm font-medium">No Feedbacks received.</p>
              <button type="button" className="dashboard-feedback-button rounded-md px-3 py-2 text-sm font-medium">
                Request Feedback
              </button>
            </div>
          </QuickCard>
        </section>

        <div className="min-w-0 space-y-4">
          <div className="dashboard-card app-theme-border flex flex-wrap items-center gap-0 overflow-hidden rounded-md border text-sm">
            <button type="button" aria-current="page" className="app-theme-active flex items-center gap-2 px-4 py-3 font-medium text-white">
              Organization
            </button>
            <span className="dashboard-muted px-4 py-3">Workspace</span>
          </div>

          <section className="dashboard-card app-theme-border overflow-hidden rounded-md border">
            <div className="app-theme-divider flex items-center gap-5 border-b px-4">
              <button type="button" className="app-theme-accent flex items-center gap-2 border-b-2 border-current px-1 py-3 text-sm font-medium">
                <PenLine className="size-4" /> Post
              </button>
              <button type="button" className="dashboard-muted flex items-center gap-2 px-1 py-3 text-sm">
                <Vote className="size-4" /> Poll
              </button>
              <button type="button" className="dashboard-muted flex items-center gap-2 px-1 py-3 text-sm">
                <PartyPopper className="size-4" /> Praise
              </button>
            </div>
            <textarea
              aria-label="Write a post"
              placeholder="Write your post here and mention your peers"
              className="dashboard-compose min-h-[104px] w-full resize-y bg-transparent px-4 py-3 text-sm outline-none placeholder:text-[var(--shell-muted)]"
              disabled
            />
          </section>

          <section className="dashboard-card app-theme-border flex min-h-[62px] items-center justify-between gap-3 rounded-md border px-4 py-3">
            <p className="dashboard-muted inline-flex items-center gap-2 text-sm">
              <Megaphone className="size-4" /> No announcements
            </p>
            <button type="button" disabled aria-label="Add announcement (coming soon)" className="app-theme-header grid size-9 place-items-center rounded-md text-white opacity-70">
              <Plus className="size-5" />
            </button>
          </section>

          <EmployeeMilestones data={data} isLoading={isLoading} isError={isError} />
          <InfinitePostFeed />
        </div>
      </div>

      {isError && (
        <p role="alert" className="text-sm text-destructive">Could not load dashboard statistics.</p>
      )}
    </div>
  );
}
