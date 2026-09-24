"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import RoleGate from "@/components/auth/RoleGate";
import { useCreateDepartment, useDepartments } from "@/hooks/useDepartments";

export default function DepartmentsPage() {
  const { data: departments, isLoading, isError } = useDepartments();
  const create = useCreateDepartment();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");

  const nameById = new Map(departments?.map((d) => [d.id, d.name]));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(
      { name: name.trim(), parentId: parentId || undefined },
      {
        onSuccess: () => {
          setOpen(false);
          setName("");
          setParentId("");
        },
      }
    );
  }

  return (
    <div className="space-y-4 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Departments</h1>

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
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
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
                    {departments?.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                {create.isError && (
                  <p className="text-sm text-red-600">{(create.error as Error).message}</p>
                )}
                <Button type="submit" className="w-full" disabled={create.isPending}>
                  {create.isPending ? "Saving..." : "Create"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </RoleGate>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {isError && <p className="text-sm text-red-600">Could not load departments.</p>}

      {departments && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Parent</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.length === 0 && (
              <TableRow>
                <TableCell colSpan={2} className="text-center text-muted-foreground">
                  No departments yet.
                </TableCell>
              </TableRow>
            )}
            {departments.map((d) => (
              <TableRow key={d.id}>
                <TableCell>{d.name}</TableCell>
                <TableCell>{d.parentId ? nameById.get(d.parentId) ?? "-" : "-"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}