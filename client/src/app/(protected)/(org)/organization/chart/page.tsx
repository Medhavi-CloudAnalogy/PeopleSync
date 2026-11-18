"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import OrgChartNode from "@/components/organization/OrgChartNode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useLocations } from "@/hooks/organization/useLocations";
import { useTeams } from "@/hooks/organization/useTeams";
import { useEmployeeDirectory, useOrgRoots, type DirectoryEmployee } from "@/hooks/directory/useDirectory";
import { downloadOrganizationSvg, printOrganizationChart } from "@/lib/organization-export";

export default function OrganizationChartPage() {
  const [departmentId, setDepartmentId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedRootId, setSelectedRootId] = useState<string>();
  const [expandAll, setExpandAll] = useState(false);
  const filters = {
    departmentId: departmentId || undefined,
    locationId: locationId || undefined,
    teamId: teamId || undefined,
  };
  const roots = useOrgRoots({ ...filters, rootId: selectedRootId });
  const matches = useEmployeeDirectory({ pageSize: 10, search: search || undefined, ...filters });
  const departments = useDepartments({ pageSize: 100 });
  const locations = useLocations({ pageSize: 100 });
  const teams = useTeams({ pageSize: 100, departmentId: departmentId || undefined });
  const loaded = useRef(new Map<string, { employee: DirectoryEmployee; level: number }>());
  const register = useCallback((employee: DirectoryEmployee, level: number) => {
    loaded.current.set(employee.id, { employee, level });
  }, []);
  const svgRows = () => [...loaded.current.values()].map(({ employee, level }) => ({
    name: employee.fullName,
    detail: `${employee.designation} · ${employee.department}`,
    level,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="print:hidden">
        <PageHeader
          title="Organization chart"
          description="Explore reporting relationships by department, location or team. Hierarchies load as you expand them."
          actions={(
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setExpandAll((value) => !value)}>{expandAll ? "Collapse all" : "Expand all"}</Button>
              <Button variant="outline" onClick={() => downloadOrganizationSvg("organization-chart.svg", svgRows())} className="gap-2"><Download className="size-4" />Image</Button>
              <Button variant="outline" onClick={printOrganizationChart} className="gap-2"><Printer className="size-4" />PDF</Button>
            </div>
          )}
        />
        <div className="mt-5 flex flex-wrap gap-3">
          <div className="relative min-w-64 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search organization hierarchy" className="pl-9" placeholder="Search an employee in the hierarchy..." value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <NativeSelect aria-label="Chart department filter" value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); setTeamId(""); setSelectedRootId(undefined); }}>
            <option value="">All departments</option>
            {departments.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Chart location filter" value={locationId} onChange={(event) => { setLocationId(event.target.value); setSelectedRootId(undefined); }}>
            <option value="">All locations</option>
            {locations.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Chart team filter" value={teamId} onChange={(event) => { setTeamId(event.target.value); setSelectedRootId(undefined); }}>
            <option value="">All teams</option>
            {teams.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </NativeSelect>
        </div>
        {search && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {matches.data?.items.map((employee) => (
              <button key={employee.id} type="button" onClick={() => { setSelectedRootId(employee.id); setSearch(""); }} className="rounded-md border bg-card p-3 text-left hover:border-primary/50">
                <span className="block font-medium">{employee.fullName}</span>
                <span className="block text-xs text-muted-foreground">{employee.designation} · {employee.department}</span>
              </button>
            ))}
          </div>
        )}
        {selectedRootId && <Button variant="ghost" className="mt-2" onClick={() => setSelectedRootId(undefined)}>Show organization roots</Button>}
      </div>

      {roots.isLoading && <p className="text-sm text-muted-foreground">Loading organization chart…</p>}
      {roots.isError && <p role="alert" className="text-sm text-destructive">Could not load the organization chart.</p>}
      {roots.data && !roots.data.length && <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">No employees match this hierarchy filter.</p>}
      {roots.data && roots.data.length > 0 && (
        <ul className="space-y-4">
          {roots.data.map((node) => <OrgChartNode key={node.employee.id} node={node} filters={filters} expandAll={expandAll} onRegister={register} />)}
        </ul>
      )}
      <p className="print:hidden text-center text-xs text-muted-foreground">
        Need a tabular view? <Link href="/employees" className="text-primary">Open the employee directory</Link>.
      </p>
    </div>
  );
}
