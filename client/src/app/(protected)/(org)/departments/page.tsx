"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import { useCreateDepartment, useDepartments } from "@/hooks/useDepartments";

export default function DepartmentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const list = useDepartments({ page, search: search || undefined });
  const options = useDepartments({ pageSize: 100 }); // parent dropdown and parent-name lookup
  const create = useCreateDepartment();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");

  const nameById = new Map(options.data?.items.map((d) => [d.id, d.name]));
  const totalPages = Math.max(1, Math.ceil((list.data?.total ?? 0) / (list.data?.pageSize ?? 20)));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(
      { name: name.trim(), parentId: parentId || undefined },
      { onSuccess: () => { setOpen(false); setName(""); setParentId(""); } }
    );
  }

  return (
    <div className="space-y-4 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Departments</h1>
        <div className="flex items-center gap-3">
          <Input
            placeholder="Search..."
            className="w-56"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); create.reset(); }}>
              <DialogTrigger asChild>
                <Button>Add department</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New department</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="parent">Parent department (optional)</Label>
                    <select
                      id="parent"
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                    >
                      <option value="">None</option>
                      {options.data?.items.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  {create.isError && <p className="text-sm text-red-600">{(create.error as Error).message}</p>}
                  <Button type="submit" className="w-full" disabled={create.isPending}>
                    {create.isPending ? "Saving..." : "Create"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </RoleGate>
        </div>
      </div>

      {list.isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {list.isError && <p className="text-sm text-red-600">Could not load departments.</p>}

      {list.data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Parent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-muted-foreground">No departments found.</TableCell>
                </TableRow>
              )}
              {list.data.items.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>{d.parentId ? nameById.get(d.parentId) ?? "-" : "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}