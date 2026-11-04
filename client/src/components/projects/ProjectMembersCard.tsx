"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useEmployees } from "@/hooks/employees/useEmployees";
import { useRemoveProjectMember, useSetProjectMember, type Project, type ProjectMember } from "@/hooks/projects/useProjects";
import { personName } from "./project-utils";

type Role = ProjectMember["role"];

export default function ProjectMembersCard({ project }: { project: Project }) {
  const setMember = useSetProjectMember();
  const removeMember = useRemoveProjectMember();
  const [search, setSearch] = useState("");
  const [removing, setRemoving] = useState<ProjectMember | null>(null);
  const term = search.trim();
  const { data: found, isFetching } = useEmployees({ search: term, pageSize: 5 });
  const memberIds = new Set(project.members.map((m) => m.employee.id));
  const candidates = term.length >= 2 ? (found?.items ?? []).filter((e) => !memberIds.has(e.id)) : [];

  async function save(employeeId: string, role: Role, message: string) {
    try {
      await setMember.mutateAsync({ projectId: project.id, employeeId, role });
      toast.success(message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the member.");
    }
  }

  async function confirmRemove() {
    if (!removing) return;
    try {
      await removeMember.mutateAsync({ projectId: project.id, employeeId: removing.employee.id });
      toast.success(`${personName(removing.employee)} removed.`);
      setRemoving(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the member.");
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle>Members ({project.members.length})</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Input
            placeholder="Search people to add by name or code..."
            aria-label="Search people to add"
            className="sm:max-w-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {term.length >= 2 && (
            <ul className="divide-y rounded-lg border">
              {candidates.length === 0 && (
                <li className="px-3 py-2 text-sm text-muted-foreground">{isFetching ? "Searching..." : "No one to add."}</li>
              )}
              {candidates.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span>{personName(e)} <span className="text-muted-foreground">{e.employeeCode}</span></span>
                  <Button size="sm" variant="outline" disabled={setMember.isPending} onClick={() => save(e.id, "MEMBER", `${personName(e)} added.`)}>
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Person</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {project.members.length === 0 && (
              <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No members yet.</TableCell></TableRow>
            )}
            {project.members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  {personName(m.employee)} <Badge variant="outline">{m.employee.employeeCode}</Badge>
                </TableCell>
                <TableCell>
                  <NativeSelect
                    size="sm"
                    aria-label={`Role for ${personName(m.employee)}`}
                    value={m.role}
                    disabled={setMember.isPending}
                    onChange={(e) => save(m.employee.id, e.target.value as Role, "Role updated.")}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="MANAGER">Manager</option>
                  </NativeSelect>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" onClick={() => setRemoving(m)}>Remove</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <AlertDialog open={!!removing} onOpenChange={(v) => !v && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing && `${personName(removing.employee)} will no longer see this project in their timesheet. Time already logged is kept.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={removeMember.isPending} onClick={(e) => { e.preventDefault(); void confirmRemove(); }}>
              {removeMember.isPending ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
