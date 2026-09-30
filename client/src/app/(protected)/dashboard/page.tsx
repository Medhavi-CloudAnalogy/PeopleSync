"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMe } from "@/hooks/useMe";
import { useDashboardStats } from "@/hooks/useDashboardStats";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function ComingSoonCard({ label, phase }: { label: string; phase: string }) {
  return (
    <Card className="border-dashed">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Coming with {phase}</p>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data: me } = useMe();
  const { data, isLoading, isError } = useDashboardStats();

  return (
    <div className="space-y-6 p-8">
      <div>
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">{me?.email} · {me?.role}</p>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {isError && <p className="text-sm text-red-600">Could not load dashboard data.</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Total employees" value={data.totalEmployees} />
            <StatCard label="Active" value={data.activeEmployees} />
            <StatCard label="On notice" value={data.onNoticeEmployees} />
            <ComingSoonCard label="Present today" phase="Phase 2 (Attendance)" />
            <ComingSoonCard label="On leave" phase="Phase 2 (Leave)" />
            <ComingSoonCard label="Pending approvals" phase="Phase 4 (Workflows)" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">New joiners (last 30 days)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.newJoiners.length === 0 && (
                  <p className="text-sm text-muted-foreground">No new joiners in the last 30 days.</p>
                )}
                {data.newJoiners.map((j) => (
                  <Link
                    key={j.id}
                    href={`/employees/${j.id}`}
                    className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-muted/60"
                  >
                    <span>{j.name} <span className="text-muted-foreground">· {j.department}</span></span>
                    <span className="text-muted-foreground">{j.joinedAt}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Upcoming birthdays</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.upcomingBirthdays.length === 0 && (
                  <p className="text-sm text-muted-foreground">No birthdays in the next 30 days.</p>
                )}
                {data.upcomingBirthdays.map((b) => (
                  <div key={b.id} className="flex items-center justify-between px-2 py-1.5 text-sm">
                    <span>{b.name}</span>
                    <span className="text-muted-foreground">{MONTHS[b.month - 1]} {b.day}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}