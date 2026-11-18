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
import { useCreateDesignation, useDesignations, useUpdateDesignation } from "@/hooks/organization/useDesignations";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { NativeSelect } from "@/components/ui/native-select";
import OrganizationLifecycleButton from "@/components/organization/OrganizationLifecycleButton";

// Keep designation management consistent with the shared organization workspace layout.
export default function DesignationsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("active");
  const [sort, setSort] = useState("name_asc");
  const { data, isLoading, isError } = useDesignations({ page, pageSize, search: search || undefined, isActive: active === "active", sort });
  const createMutation = useCreateDesignation();
  const updateMutation = useUpdateDesignation();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("");
  const [grade, setGrade] = useState("");
  const create = editingId ? updateMutation : createMutation;

  function reset() {
    setTitle("");
    setLevel("");
    setGrade("");
    setEditingId(null);
    createMutation.reset();
    updateMutation.reset();
  }

  function openEdit(d: { id: string; title: string; level: number | null; grade: string | null }) {
    reset();
    setEditingId(d.id);
    setTitle(d.title);
    setLevel(d.level != null ? String(d.level) : "");
    setGrade(d.grade ?? "");
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const vars = { title: title.trim(), level: level ? Number(level) : undefined, grade: grade.trim() || undefined };
    const onSuccess = () => { setOpen(false); reset(); };
    if (editingId) updateMutation.mutate({ id: editingId, ...vars }, { onSuccess });
    else createMutation.mutate(vars, { onSuccess });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Designations" description="Maintain the roles and levels used across your organization." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            placeholder="Search..."
            aria-label="Search designations"
            className="sm:max-w-xs"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <NativeSelect aria-label="Filter designation status" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </NativeSelect>
          <NativeSelect aria-label="Sort designations" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
            <option value="name_asc">Name A–Z</option><option value="name_desc">Name Z–A</option><option value="created_desc">Newest</option>
          </NativeSelect>
          <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); reset(); }}>
              <DialogTrigger asChild>
                <Button>Add designation</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingId ? "Edit designation" : "New designation"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" required minLength={2} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="grade">Grade</Label>
                    <Input id="grade" maxLength={50} value={grade} onChange={(e) => setGrade(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="level">Level (optional, lower = more senior)</Label>
                    <Input id="level" type="number" min={1} max={50} value={level} onChange={(e) => setLevel(e.target.value)} />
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

      {isLoading && <ListSkeleton label="Loading designations" />}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load designations.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Headcount</TableHead>
                <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}><TableHead className="w-24 text-right">Actions</TableHead></RoleGate>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">No designations found.</TableCell>
                </TableRow>
              )}
              {data.items.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.title}</TableCell>
                  <TableCell>{d.level ?? "-"}</TableCell>
                  <TableCell>{d.grade ?? "-"}</TableCell>
                  <TableCell>{d.employeeCount}</TableCell>
                  <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(d)}>Edit</Button>
                      <OrganizationLifecycleButton entity="Designation" id={d.id} isActive={d.isActive} />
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