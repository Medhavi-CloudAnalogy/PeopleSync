"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, Users, UserPlus } from "lucide-react";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import PageHeader from "@/components/common/PageHeader";
import { useEmployees, type EmploymentStatus } from "@/hooks/employees/useEmployees";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { HR_ROLES } from "@/lib/roles";

const STATUS_LABEL: Record<EmploymentStatus, string> = {
  ACTIVE: "Active",
  ON_NOTICE: "On notice",
  EXITED: "Exited",
};

// Present employee records in a responsive directory while preserving existing filters and pagination.
export default function EmployeesPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState<EmploymentStatus | "">("");

  const { data, isLoading, isError } = useEmployees({
    page,
      pageSize,
    search: search || undefined,
    departmentId: departmentId || undefined,
    status: status || undefined,
  });
  const departments = useDepartments({ pageSize: 100 });

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Employees"
        description="Manage people, roles, and employment status across your organization."
        actions={(
          <RoleGate allow={HR_ROLES}>
            <Button asChild className="gap-2">
              <Link href="/employees/new"><UserPlus className="size-4" />Add employee</Link>
            </Button>
          </RoleGate>
        )}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, code or email..."
            aria-label="Search employees"
            className="pl-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          aria-label="Filter by department"
          value={departmentId}
          onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:w-auto"
        >
          <option value="">All departments</option>
          {departments.data?.items.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by employment status"
          value={status}
          onChange={(e) => { setStatus(e.target.value as EmploymentStatus | ""); setPage(1); }}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:w-auto"
        >
          <option value="">Active and on notice</option>
          <option value="ACTIVE">Active only</option>
          <option value="ON_NOTICE">On notice only</option>
          <option value="EXITED">Exited</option>
        </select>
        <div className="flex items-center gap-2 text-sm text-muted-foreground sm:ml-auto">
          <Users className="size-4 text-primary" />
          <span><span className="font-semibold text-foreground">{data?.total ?? "—"}</span> people</span>
        </div>
      </div>

      {isLoading && <p role="status" className="border-l-2 border-primary py-3 pl-4 text-sm text-muted-foreground">Loading employees...</p>}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load employees.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-28 text-center text-muted-foreground">No employees match these filters.</TableCell>
                </TableRow>
              )}
              {data.items.map((e) => (
                <TableRow
                  key={e.id}
                  tabIndex={0}
                  aria-label={`Open details for ${e.firstName} ${e.lastName}`}
                  className="group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  onClick={() => router.push(`/employees/${e.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      router.push(`/employees/${e.id}`);
                    }
                  }}
                >
                  <TableCell>
                    <span className="flex min-w-52 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        {e.firstName.charAt(0)}{e.lastName.charAt(0)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-foreground group-hover:text-primary">{e.firstName} {e.lastName}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{e.employeeCode}</span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="font-medium">{e.designation.title}</TableCell>
                  <TableCell><span className="inline-flex items-center gap-2 text-muted-foreground"><span className="size-1.5 rounded-full bg-primary/70" />{e.department.name}</span></TableCell>
                  <TableCell>
                    <Badge variant={e.status === "ACTIVE" ? "default" : e.status === "ON_NOTICE" ? "secondary" : "outline"}>
                      <span className="size-1.5 rounded-full bg-current/70" />
                      {STATUS_LABEL[e.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
        </>
      )}
    </div>
  );
}
