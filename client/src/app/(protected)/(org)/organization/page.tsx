"use client";

import Link from "next/link";
import { Building2, GitFork, MapPin, Network, Users } from "lucide-react";
import RoleGate from "@/components/auth/RoleGate";
import PageHeader from "@/components/common/PageHeader";
import DistributionList from "@/components/organization/DistributionList";
import { Button } from "@/components/ui/button";
import { useDirectReports, useMyManager } from "@/hooks/directory/useDirectory";
import { useOrganizationStats } from "@/hooks/organization/useOrganization";
import { HR_ROLES } from "@/lib/roles";
import { useMe } from "@/hooks/auth/useMe";

export default function OrganizationOverviewPage() {
  const { data: me } = useMe();
  const canViewStats = !!me && HR_ROLES.includes(me.role);
  const stats = useOrganizationStats(canViewStats);
  const manager = useMyManager();
  const reports = useDirectReports({ pageSize: 5 });

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Organization"
        description="Understand your people structure, reporting relationships and organization distribution."
        actions={<Button asChild className="gap-2"><Link href="/organization/chart"><Network className="size-4" />Organization chart</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/employees" className="rounded-lg border bg-card p-5 hover:border-primary/50">
          <Users className="size-5 text-primary" />
          <p className="mt-4 text-2xl font-semibold">{stats.data?.totalActiveEmployees ?? "—"}</p>
          <p className="text-sm text-muted-foreground">Active employees</p>
        </Link>
        <Link href="/departments" className="rounded-lg border bg-card p-5 hover:border-primary/50">
          <Building2 className="size-5 text-primary" />
          <p className="mt-4 text-2xl font-semibold">{stats.data?.byDepartment.length ?? "—"}</p>
          <p className="text-sm text-muted-foreground">Departments represented</p>
        </Link>
        <Link href="/organization/chart" className="rounded-lg border bg-card p-5 hover:border-primary/50">
          <GitFork className="size-5 text-primary" />
          <p className="mt-4 text-2xl font-semibold">{reports.data?.total ?? "—"}</p>
          <p className="text-sm text-muted-foreground">Your direct reports</p>
        </Link>
        <Link href="/locations" className="rounded-lg border bg-card p-5 hover:border-primary/50">
          <MapPin className="size-5 text-primary" />
          <p className="mt-4 text-2xl font-semibold">{stats.data?.byLocation.length ?? "—"}</p>
          <p className="text-sm text-muted-foreground">Locations represented</p>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="font-semibold">My manager</h2>
          {manager.isLoading && <p className="mt-4 text-sm text-muted-foreground">Loading manager…</p>}
          {!manager.isLoading && !manager.data && <p className="mt-4 text-sm text-muted-foreground">You do not have a reporting manager assigned.</p>}
          {manager.data && (
            <Link href={`/employees/${manager.data.id}`} className="mt-4 block rounded-md border p-4 hover:border-primary/50">
              <p className="font-medium">{manager.data.fullName}</p>
              <p className="text-sm text-muted-foreground">{manager.data.designation} · {manager.data.department}</p>
            </Link>
          )}
        </section>
        <section className="rounded-lg border bg-card p-5">
          <div className="flex items-center justify-between"><h2 className="font-semibold">My direct reports</h2><Link className="text-sm text-primary" href="/organization/chart">View chart</Link></div>
          <div className="mt-4 space-y-2">
            {reports.data?.items.map((employee) => (
              <Link key={employee.id} href={`/employees/${employee.id}`} className="block rounded-md bg-muted/40 px-3 py-2 text-sm">
                <span className="font-medium">{employee.fullName}</span>
                <span className="ml-2 text-muted-foreground">{employee.designation}</span>
              </Link>
            ))}
            {!reports.data?.items.length && <p className="text-sm text-muted-foreground">No direct reports assigned.</p>}
          </div>
        </section>
      </div>

      <RoleGate allow={HR_ROLES}>
        {stats.isError && <p role="alert" className="text-sm text-destructive">Could not load organization analytics.</p>}
        {stats.data && (
          <div className="grid gap-4 md:grid-cols-2">
            <DistributionList title="Employees by department" items={stats.data.byDepartment} />
            <DistributionList title="Employees by designation" items={stats.data.byDesignation} />
            <DistributionList title="Employees by location" items={stats.data.byLocation} />
            <DistributionList title="Employees by team" items={stats.data.byTeam} />
            <DistributionList title="Employment type" items={stats.data.byEmploymentType} />
            <DistributionList title="Employment status" items={stats.data.byStatus} />
            <DistributionList title="Business units" items={stats.data.byBusinessUnit} />
            <DistributionList title="Cost centres" items={stats.data.byCostCentre} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/departments">Manage departments</Link></Button>
          <Button asChild variant="outline"><Link href="/business-units">Business units</Link></Button>
          <Button asChild variant="outline"><Link href="/cost-centres">Cost centres</Link></Button>
        </div>
      </RoleGate>
    </div>
  );
}
