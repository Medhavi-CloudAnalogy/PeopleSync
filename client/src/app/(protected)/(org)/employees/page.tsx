"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import { useEmployees, type EmploymentStatus } from "@/hooks/useEmployees";
import { useDepartments } from "@/hooks/useDepartments";
import { HR_ROLES } from "@/lib/roles";

const STATUS_LABEL: Record<EmploymentStatus, string> = {
  ACTIVE: "Active",
  ON_NOTICE: "On notice",
  EXITED: "Exited",
};

export default function EmployeesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState<EmploymentStatus | "">("");

  const { data, isLoading, isError } = useEmployees({
    page,
    search: search || undefined,
    departmentId: departmentId || undefined,
    status: status || undefined,
  });
  const departments = useDepartments({ pageSize: 100 });

  return (
    <div className="space-y-4 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Employees</h1>
        <RoleGate allow={HR_ROLES}>
          <Button asChild>
            <Link href="/employees/new">Add employee</Link>
          </Button>
        </RoleGate>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search name, code or email..."
          className="w-64"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select
          value={departmentId}
          onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}
          className="h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          <option value="">All departments</option>
          {departments.data?.items.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value as EmploymentStatus | ""); setPage(1); }}
          className="h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          <option value="">Active and on notice</option>
          <option value="ACTIVE">Active only</option>
          <option value="ON_NOTICE">On notice only</option>
          <option value="EXITED">Exited</option>
        </select>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {isError && <p className="text-sm text-red-600">Could not load employees.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">No employees found.</TableCell>
                </TableRow>
              )}
              {data.items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link href={`/employees/${e.id}`} className="hover:underline">{e.employeeCode}</Link>
                  </TableCell>
                  <TableCell>{e.firstName} {e.lastName}</TableCell>
                  <TableCell>{e.designation.title}</TableCell>
                  <TableCell>{e.department.name}</TableCell>
                  <TableCell>
                    <Badge variant={e.status === "EXITED" ? "secondary" : "default"}>
                      {STATUS_LABEL[e.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}
