"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import PageHeader from "@/components/common/PageHeader";
import { useCreateTeam, useTeams, useUpdateTeam } from "@/hooks/organization/useTeams";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { NativeSelect } from "@/components/ui/native-select";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { useEmployeeDirectory } from "@/hooks/directory/useDirectory";
import OrganizationLifecycleButton from "@/components/organization/OrganizationLifecycleButton";

// Keep team management consistent with the shared organization workspace layout.
export default function TeamsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [active, setActive] = useState("active");
  const [sort, setSort] = useState("name_asc");
  const [departmentId, setDepartmentId] = useState("");
  const { data, isLoading, isError } = useTeams({
    page,
      pageSize,
    search: search || undefined,
    departmentId: departmentFilter || undefined,
    isActive: active === "active",
    sort,
  });
  const departments = useDepartments({ pageSize: 100 });
  const people = useEmployeeDirectory({ pageSize: 100, status: "ACTIVE", departmentId: departmentId || undefined });
  const createMutation = useCreateTeam();
  const updateMutation = useUpdateTeam();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [leadId, setLeadId] = useState("");
  const create = editingId ? updateMutation : createMutation;

  function reset() {
    setName("");
    setDepartmentId("");
    setLeadId("");
    setEditingId(null);
    createMutation.reset();
    updateMutation.reset();
  }

  function openEdit(t: { id: string; name: string; leadId: string | null; department: { id: string } }) {
    reset();
    setEditingId(t.id);
    setName(t.name);
    setDepartmentId(t.department.id);
    setLeadId(t.leadId ?? "");
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const vars = { name: name.trim(), departmentId, leadId: leadId || null };
    const onSuccess = () => { setOpen(false); reset(); };
    if (editingId) updateMutation.mutate({ id: editingId, ...vars }, { onSuccess });
    else createMutation.mutate({ ...vars, leadId: vars.leadId || undefined }, { onSuccess });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Teams" description="Group employees by department and team." />
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <NativeSelect
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}
            className="w-full sm:w-auto"
          >
            <option value="">All departments</option>
            {departments.data?.items.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </NativeSelect>
          <NativeSelect aria-label="Filter team status" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </NativeSelect>
          <NativeSelect aria-label="Sort teams" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
            <option value="name_asc">Name A–Z</option><option value="name_desc">Name Z–A</option><option value="created_desc">Newest</option>
          </NativeSelect>
          <Input
            placeholder="Search..."
            aria-label="Search teams"
            className="sm:max-w-xs"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); reset(); }}>
              <DialogTrigger asChild>
                <Button>Add team</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingId ? "Edit team" : "New team"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="team-name">Name</Label>
                    <Input id="team-name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="team-lead">Team lead</Label>
                    <NativeSelect id="team-lead" value={leadId} onChange={(e) => setLeadId(e.target.value)} className="w-full">
                      <option value="">Not assigned</option>
                      {people.data?.items.map((employee) => (
                        <option key={employee.id} value={employee.id}>{employee.fullName} · {employee.designation}</option>
                      ))}
                    </NativeSelect>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="team-department">Department</Label>
                    <NativeSelect
                      id="team-department"
                      required
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className="w-full"
                    >
                      <option value="">Select a department</option>
                      {departments.data?.items.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </NativeSelect>
                  </div>
                  {create.isError && <p className="text-sm text-destructive">{(create.error as Error).message}</p>}
                  <Button type="submit" className="w-full" disabled={create.isPending}>
                    {create.isPending ? "Saving..." : editingId ? "Save changes" : "Create"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </RoleGate>
      </div>

      {isLoading && <ListSkeleton label="Loading teams" />}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load teams.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Team</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Headcount</TableHead>
                <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}><TableHead className="w-24 text-right">Actions</TableHead></RoleGate>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">No teams found.</TableCell>
                </TableRow>
              )}
              {data.items.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.name}</TableCell>
                  <TableCell>{t.department.name}</TableCell>
                  <TableCell>{t.employeeCount}</TableCell>
                  <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(t)}>Edit</Button>
                      <OrganizationLifecycleButton entity="Team" id={t.id} isActive={t.isActive} />
                    </TableCell>
                  </RoleGate>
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