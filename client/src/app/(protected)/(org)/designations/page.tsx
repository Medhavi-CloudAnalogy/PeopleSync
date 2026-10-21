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
import { useCreateDesignation, useDesignations } from "@/hooks/organization/useDesignations";

// Keep designation management consistent with the shared organization workspace layout.
export default function DesignationsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const { data, isLoading, isError } = useDesignations({ page, pageSize, search: search || undefined });
  const create = useCreateDesignation();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(
      { title: title.trim(), level: level ? Number(level) : undefined },
      { onSuccess: () => { setOpen(false); setTitle(""); setLevel(""); } }
    );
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
          <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); create.reset(); }}>
              <DialogTrigger asChild>
                <Button>Add designation</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New designation</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" required minLength={2} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="level">Level (optional, lower = more senior)</Label>
                    <Input id="level" type="number" min={1} max={50} value={level} onChange={(e) => setLevel(e.target.value)} />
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

      {isLoading && <p role="status" className="border-l-2 border-primary py-3 pl-4 text-sm text-muted-foreground">Loading designations...</p>}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load designations.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Level</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-muted-foreground">No designations found.</TableCell>
                </TableRow>
              )}
              {data.items.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.title}</TableCell>
                  <TableCell>{d.level ?? "-"}</TableCell>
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