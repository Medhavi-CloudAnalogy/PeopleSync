"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, UserPlus, Download } from "lucide-react";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import PageHeader from "@/components/common/PageHeader";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useEmployeeDirectory, type DirectoryEmploymentStatus, type DirectoryEmploymentType } from "@/hooks/directory/useDirectory";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useDesignations } from "@/hooks/organization/useDesignations";
import { useLocations } from "@/hooks/organization/useLocations";
import { useTeams } from "@/hooks/organization/useTeams";
import { exportEmployeeDirectory } from "@/hooks/organization/useOrganization";
import { downloadCsv, downloadExcel } from "@/lib/organization-export";
import { HR_ROLES } from "@/lib/roles";
import BulkAssignmentDialog from "@/components/organization/BulkAssignmentDialog";

const STATUS_LABEL: Record<DirectoryEmploymentStatus, string> = {
  ACTIVE: "Active",
  ON_NOTICE: "On notice",
  EXITED: "Exited",
};

export default function EmployeesPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designationId, setDesignationId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [managerId, setManagerId] = useState("");
  const [status, setStatus] = useState<DirectoryEmploymentStatus | "">("");
  const [employmentType, setEmploymentType] = useState<DirectoryEmploymentType | "">("");
  const [sortBy, setSortBy] = useState<"NAME" | "CODE" | "JOINED_AT">("NAME");
  const [sortDir, setSortDir] = useState<"ASC" | "DESC">("ASC");
  const [exporting, setExporting] = useState<"csv" | "excel" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  const filters = {
    search: search || undefined,
    departmentId: departmentId || undefined,
    designationId: designationId || undefined,
    locationId: locationId || undefined,
    teamId: teamId || undefined,
    managerId: managerId || undefined,
    status: status || undefined,
    employmentType: employmentType || undefined,
    sortBy,
    sortDir,
  };
  const { data, isLoading, isError } = useEmployeeDirectory({ page, pageSize, ...filters });
  const people = useEmployeeDirectory({ pageSize: 100, status: "ACTIVE" });
  const departments = useDepartments({ pageSize: 100 });
  const designations = useDesignations({ pageSize: 100 });
  const locations = useLocations({ pageSize: 100 });
  const teams = useTeams({ pageSize: 100, departmentId: departmentId || undefined });

  const resetPage = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  async function exportRows(kind: "csv" | "excel") {
    setExporting(kind);
    try {
      const rows = await exportEmployeeDirectory(filters);
      const matrix = rows.map((employee) => [
        employee.employeeCode,
        employee.fullName,
        employee.workEmail,
        employee.phone,
        employee.designation,
        employee.department,
        employee.team,
        employee.location,
        employee.manager?.fullName,
        employee.employmentType.replaceAll("_", " "),
        employee.status.replaceAll("_", " "),
      ]);
      const headings = ["Employee code", "Name", "Email", "Phone", "Designation", "Department", "Team", "Location", "Manager", "Employment type", "Status"];
      if (kind === "csv") downloadCsv("employee-directory.csv", [headings, ...matrix]);
      else downloadExcel("employee-directory.xls", headings, matrix);
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Employee directory"
        description="Find people across departments, roles, teams, locations, and reporting lines."
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="gap-2" disabled={!!exporting} onClick={() => void exportRows("csv")}>
              <Download className="size-4" />{exporting === "csv" ? "Exporting..." : "CSV"}
            </Button>
            <Button variant="outline" disabled={!!exporting} onClick={() => void exportRows("excel")}>
              {exporting === "excel" ? "Exporting..." : "Excel"}
            </Button>
            <RoleGate allow={HR_ROLES}>
              <Button asChild className="gap-2">
                <Link href="/employees/new"><UserPlus className="size-4" />Add employee</Link>
              </Button>
            </RoleGate>
          </div>
        )}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, code, email or organization..."
            aria-label="Search employees"
            className="pl-9"
            value={search}
            onChange={(e) => resetPage(setSearch, e.target.value)}
          />
        </div>
        <NativeSelect aria-label="Filter by department" value={departmentId} onChange={(e) => resetPage(setDepartmentId, e.target.value)}>
          <option value="">All departments</option>
          {departments.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter by designation" value={designationId} onChange={(e) => resetPage(setDesignationId, e.target.value)}>
          <option value="">All designations</option>
          {designations.data?.items.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter by location" value={locationId} onChange={(e) => resetPage(setLocationId, e.target.value)}>
          <option value="">All locations</option>
          {locations.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter by team" value={teamId} onChange={(e) => resetPage(setTeamId, e.target.value)}>
          <option value="">All teams</option>
          {teams.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter by manager" value={managerId} onChange={(e) => resetPage(setManagerId, e.target.value)}>
          <option value="">All managers</option>
          {people.data?.items.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter by employment type" value={employmentType} onChange={(e) => resetPage((v) => setEmploymentType(v as DirectoryEmploymentType | ""), e.target.value)}>
          <option value="">All employment types</option>
          <option value="FULL_TIME">Full time</option>
          <option value="PART_TIME">Part time</option>
          <option value="CONTRACT">Contract</option>
          <option value="INTERN">Intern</option>
        </NativeSelect>
        <NativeSelect aria-label="Filter by employee status" value={status} onChange={(e) => resetPage((v) => setStatus(v as DirectoryEmploymentStatus | ""), e.target.value)}>
          <option value="">Active and on notice</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_NOTICE">On notice</option>
          <RoleGate allow={HR_ROLES}><option value="EXITED">Exited</option></RoleGate>
        </NativeSelect>
        <NativeSelect aria-label="Sort employees" value={`${sortBy}:${sortDir}`} onChange={(e) => {
          const [field, direction] = e.target.value.split(":") as [typeof sortBy, typeof sortDir];
          setSortBy(field); setSortDir(direction); setPage(1);
        }}>
          <option value="NAME:ASC">Name A–Z</option>
          <option value="NAME:DESC">Name Z–A</option>
          <option value="CODE:ASC">Employee code</option>
          <option value="JOINED_AT:DESC">Newest joiners</option>
          <option value="JOINED_AT:ASC">Oldest joiners</option>
        </NativeSelect>
        <div className="flex items-center gap-2 text-sm text-muted-foreground sm:ml-auto">
          <Users className="size-4 text-primary" />
          <span><span className="font-semibold text-foreground">{data?.total ?? "—"}</span> people</span>
        </div>
        <RoleGate allow={HR_ROLES}><BulkAssignmentDialog employeeIds={selected} onSuccess={() => setSelected([])} /></RoleGate>
      </div>

      {isLoading && <ListSkeleton label="Loading employees" />}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load the employee directory.</p>}
      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"><span className="sr-only">Select</span></TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Department / Team</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data.items.length && <TableRow><TableCell colSpan={7} className="h-28 text-center text-muted-foreground">No employees match these filters.</TableCell></TableRow>}
              {data.items.map((employee) => (
                <TableRow
                  key={employee.id}
                  tabIndex={0}
                  aria-label={`Open details for ${employee.fullName}`}
                  className="cursor-pointer"
                  onClick={() => router.push(`/employees/${employee.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      router.push(`/employees/${employee.id}`);
                    }
                  }}
                >
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    <RoleGate allow={HR_ROLES}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${employee.fullName}`}
                        checked={selected.includes(employee.id)}
                        onChange={(event) => setSelected((ids) => event.target.checked ? [...ids, employee.id] : ids.filter((id) => id !== employee.id))}
                      />
                    </RoleGate>
                  </TableCell>
                  <TableCell>
                    <span className="block font-semibold">{employee.fullName}</span>
                    <span className="block text-xs text-muted-foreground">{employee.employeeCode} · {employee.workEmail}</span>
                  </TableCell>
                  <TableCell>{employee.designation}</TableCell>
                  <TableCell>{employee.department}<span className="block text-xs text-muted-foreground">{employee.team ?? "No team"}</span></TableCell>
                  <TableCell>{employee.location}</TableCell>
                  <TableCell>{employee.manager?.fullName ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={employee.status === "ACTIVE" ? "default" : employee.status === "ON_NOTICE" ? "secondary" : "outline"}>
                      {STATUS_LABEL[employee.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} onPageSize={(next) => { setPageSize(next); setPage(1); }} />
        </>
      )}
    </div>
  );
}
