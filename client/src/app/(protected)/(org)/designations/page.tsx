"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import { useCreateDesignation, useDesignations } from "@/hooks/useDesignations";

export default function DesignationsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isLoading, isError } = useDesignations({ page, search: search || undefined });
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
    <div className="space-y-4 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Designations</h1>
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
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {isError && <p className="text-sm text-red-600">Could not load designations.</p>}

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
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}