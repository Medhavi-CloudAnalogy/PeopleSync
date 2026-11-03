"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useCreateProjectTask, useUpdateProjectTask, type ProjectTask } from "@/hooks/projects/useProjects";
import { KIND_LABEL } from "./project-utils";

type Kind = ProjectTask["kind"];

export default function TaskFormDialog({
  projectId,
  task,
  onClose,
}: {
  projectId: string;
  task?: ProjectTask;
  onClose: () => void;
}) {
  const create = useCreateProjectTask();
  const update = useUpdateProjectTask();
  const [name, setName] = useState(task?.name ?? "");
  const [kind, setKind] = useState<Kind>(task?.kind ?? "BILLABLE");
  const [touched, setTouched] = useState(false);
  const trimmed = name.trim();
  const invalid = trimmed.length < 2 || trimmed.length > 100;
  const pending = create.isPending || update.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (invalid) return;
    try {
      if (task) await update.mutateAsync({ id: task.id, input: { name: trimmed, kind } });
      else await create.mutateAsync({ projectId, input: { name: trimmed, kind } });
      toast.success(task ? "Task updated." : "Task added.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the task.");
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{task ? `Edit ${task.code}` : "New task"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="t-name">Task name</Label>
            <Input id="t-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} aria-invalid={touched && invalid} />
            {touched && invalid && <p role="alert" className="text-xs text-destructive">Name must be 2 to 100 characters.</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-kind">Type</Label>
            <NativeSelect id="t-kind" className="w-full" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </NativeSelect>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving..." : task ? "Save changes" : "Add task"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
