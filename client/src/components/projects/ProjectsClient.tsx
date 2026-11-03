"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import RoleGate from "@/components/auth/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProjects } from "@/hooks/projects/useProjects";
import ProjectFormDialog from "./ProjectFormDialog";
import { PROJECT_MANAGE_ROLES, ProjectStatusBadge, personName } from "./project-utils";

type StatusFilter = "" | "ACTIVE" | "ON_HOLD" | "CLOSED";

export default function ProjectsClient() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [creating, setCreating] = useState(false);
  const { data, isLoading, isError, refetch } = useProjects({
    page,
    pageSize,
    search: search.trim() || undefined,
    status: status || undefined,
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Projects"
        description="Create projects, assign people and manage the tasks they log time against."
        actions={
          <RoleGate allow={[...PROJECT_MANAGE_ROLES]}>
            <Button onClick={() => setCreating(true)}>Add project</Button>
          </RoleGate>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search by name, code or client..."
          aria-label="Search projects"
          className="sm:max-w-xs"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <NativeSelect
          aria-label="Filter by status"
          value={status}
          onChange={(e) => { setStatus(e.target.value as StatusFilter); setPage(1); }}
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On hold</option>
          <option value="CLOSED">Closed</option>
        </NativeSelect>
      </div>

      {isLoading && <ListSkeleton label="Loading projects" />}
      {isError && (
        <div role="alert" className="flex items-center justify-between border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">
          Could not load projects.
          <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
        </div>
      )}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Managers</TableHead>
                <TableHead className="text-right">Members</TableHead>
                <TableHead className="text-right">Tasks</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">No projects found.</TableCell>
                </TableRow>
              )}
              {data.items.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.code}</div>
                  </TableCell>
                  <TableCell>{p.clientName ?? "-"}</TableCell>
                  <TableCell><ProjectStatusBadge status={p.status} /></TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {p.members.filter((m) => m.role === "MANAGER").map((m) => personName(m.employee)).join(", ") || "-"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{p.members.length}</TableCell>
                  <TableCell className="text-right tabular-nums">{p.tasks.length}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => router.push(`/projects/${p.id}`)}>Manage</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
        </>
      )}

      {creating && (
        <ProjectFormDialog
          open
          onOpenChange={(v) => !v && setCreating(false)}
          onSaved={(id) => router.push(`/projects/${id}`)}
        />
      )}
    </div>
  );
}
