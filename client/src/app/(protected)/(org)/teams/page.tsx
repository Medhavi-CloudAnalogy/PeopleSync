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

// Keep team management consistent with the shared organization workspace layout.
export default function TeamsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const { data, isLoading, isError } = useTeams({
    page,
      pageSize,
    search: search || undefined,
    departmentId: departmentFilter || undefined,
  });
  const departments = useDepartments({ pageSize: 100 });
  const createMutation = useCreateTeam();
  const updateMutation = useUpdateTeam();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const create = editingId ? updateMutation : createMutation;

  function reset() {
    setName("");
    setDepartmentId("");
    setEditingId(null);
    createMutation.reset();
    updateMutation.reset();
  }

  function openEdit(t: { id: string; name: string; department: { id: string } }) {
    reset();
    setEditingId(t.id);
    setName(t.name);
    setDepartmentId(t.department.id);
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const vars = { name: name.trim(), departmentId };
    const onSuccess = () => { setOpen(false); reset(); };
    if (editingId) updateMutation.mutate({ id: editingId, ...vars }, { onSuccess });
    else createMutation.mutate(vars, { onSuccess });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Teams" description="Group employees by department and team." />
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:w-auto"
          >
            <option value="">All departments</option>
            {departments.data?.items.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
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
                    <Label htmlFor="team-department">Department</Label>
                    <select
                      id="team-department"
                      required
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                    >
                      <option value="">Select a department</option>
                      {departments.data?.items.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  {create.isError && <p className="text-sm text-red-600">{(create.error as Error).message}</p>}
                  <Button type="submit" className="w-full" disabled={create.isPending}>
                    {create.isPending ? "Saving..." : editingId ? "Save changes" : "Create"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </RoleGate>
      </div>

      {isLoading && <p role="status" className="border-l-2 border-primary py-3 pl-4 text-sm text-muted-foreground">Loading teams...</p>}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load teams.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Team</TableHead>
                <TableHead>Department</TableHead>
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
                  <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(t)}>Edit</Button>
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