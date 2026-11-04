"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSetProjectTaskActive, type Project, type ProjectTask } from "@/hooks/projects/useProjects";
import TaskFormDialog from "./TaskFormDialog";
import { KIND_LABEL } from "./project-utils";

export default function ProjectTasksCard({ project }: { project: Project }) {
  const setActive = useSetProjectTaskActive();
  const [dialog, setDialog] = useState<{ task?: ProjectTask } | null>(null);

  async function toggle(t: ProjectTask) {
    try {
      await setActive.mutateAsync({ id: t.id, isActive: !t.isActive });
      toast.success(t.isActive ? `${t.code} deactivated.` : `${t.code} activated.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the task.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Tasks ({project.tasks.length})</CardTitle>
        <Button size="sm" onClick={() => setDialog({})}>Add task</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-48 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {project.tasks.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No tasks yet. Add one so members can log time.</TableCell></TableRow>
            )}
            {project.tasks.map((t) => (
              <TableRow key={t.id} className={t.isActive ? undefined : "text-muted-foreground"}>
                <TableCell className="tabular-nums">{t.code}</TableCell>
                <TableCell>{t.name}</TableCell>
                <TableCell><Badge variant="outline">{KIND_LABEL[t.kind]}</Badge></TableCell>
                <TableCell><Badge variant={t.isActive ? "default" : "secondary"}>{t.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                <TableCell className="space-x-2 text-right">
                  <Button variant="outline" size="sm" onClick={() => setDialog({ task: t })}>Edit</Button>
                  <Button variant="outline" size="sm" disabled={setActive.isPending} onClick={() => toggle(t)}>
                    {t.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      {dialog && <TaskFormDialog projectId={project.id} task={dialog.task} onClose={() => setDialog(null)} />}
    </Card>
  );
}
