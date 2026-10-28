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
import { useCreateDepartment, useDepartments, useUpdateDepartment } from "@/hooks/organization/useDepartments";
import { NativeSelect } from "@/components/ui/native-select";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";

// Keep department management consistent with the shared organization workspace layout.
export default function DepartmentsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const list = useDepartments({ page, pageSize, search: search || undefined });
  const options = useDepartments({ pageSize: 100 }); // parent dropdown and parent-name lookup
  const createMutation = useCreateDepartment();
  const updateMutation = useUpdateDepartment();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const create = editingId ? updateMutation : createMutation;

  const nameById = new Map(options.data?.items.map((d) => [d.id, d.name]));

  function reset() {
    setName("");
    setParentId("");
    setEditingId(null);
    createMutation.reset();
    updateMutation.reset();
  }

  function openEdit(d: { id: string; name: string; parentId: string | null }) {
    reset();
    setEditingId(d.id);
    setName(d.name);
    setParentId(d.parentId ?? "");
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const onSuccess = () => { setOpen(false); reset(); };
    if (editingId) updateMutation.mutate({ id: editingId, name: name.trim() }, { onSuccess });
    else createMutation.mutate({ name: name.trim(), parentId: parentId || undefined }, { onSuccess });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Departments" description="Organize reporting lines and teams across your company." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            placeholder="Search..."
            aria-label="Search departments"
            className="sm:max-w-xs"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); reset(); }}>
              <DialogTrigger asChild>
                <Button>Add department</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingId ? "Edit department" : "New department"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="parent">Parent department (optional)</Label>
                    <NativeSelect
                      id="parent"
                      value={parentId}
                      disabled={!!editingId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="w-full"
                    >
                      <option value="">None</option>
                      {options.data?.items.map((d) => (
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

      {list.isLoading && <ListSkeleton label="Loading departments" />}
      {list.isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load departments.</p>}

      {list.data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Parent</TableHead>
                <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}><TableHead className="w-24 text-right">Actions</TableHead></RoleGate>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">No departments found.</TableCell>
                </TableRow>
              )}
              {list.data.items.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>{d.parentId ? nameById.get(d.parentId) ?? "-" : "-"}</TableCell>
                  <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(d)}>Edit</Button>
                    </TableCell>
                  </RoleGate>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
        </>
      )}
    </div>
  );
}