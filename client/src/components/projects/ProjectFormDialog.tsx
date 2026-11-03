"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateProject, useUpdateProject, type Project } from "@/hooks/projects/useProjects";

type Form = { code: string; name: string; clientName: string; startsOn: string; endsOn: string };

const fromProject = (p?: Project): Form => ({
  code: p?.code ?? "",
  name: p?.name ?? "",
  clientName: p?.clientName ?? "",
  startsOn: p?.startsOn ?? "",
  endsOn: p?.endsOn ?? "",
});

// Mirrors the server rules so mistakes show up before the request is sent.
function validate(f: Form, codeLocked: boolean): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  const code = f.code.trim();
  if (!codeLocked && (code.length < 2 || code.length > 40)) e.code = "Code must be 2 to 40 characters.";
  if (f.name.trim().length < 2 || f.name.trim().length > 100) e.name = "Name must be 2 to 100 characters.";
  if (f.clientName.trim().length > 100) e.clientName = "Client name can be at most 100 characters.";
  if (f.startsOn && f.endsOn && f.endsOn < f.startsOn) e.endsOn = "End date is before the start date.";
  return e;
}

export default function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
  onSaved?: (id: string) => void;
}) {
  const create = useCreateProject();
  const update = useUpdateProject();
  const [form, setForm] = useState<Form>(() => fromProject(project));
  const [touched, setTouched] = useState(false);
  const pending = create.isPending || update.isPending;
  // task codes derive from the project code, so it is frozen once tasks exist
  const codeLocked = !!project && project.tasks.length > 0;
  const errors = validate(form, codeLocked);
  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    const input = {
      code: form.code.trim(),
      name: form.name.trim(),
      clientName: form.clientName.trim() || undefined,
      startsOn: form.startsOn || undefined,
      endsOn: form.endsOn || undefined,
    };
    try {
      if (project) {
        await update.mutateAsync({ id: project.id, input });
        toast.success("Project updated.");
        onSaved?.(project.id);
      } else {
        const res = (await create.mutateAsync({ input })) as { createProject: { id: string } };
        toast.success("Project created.");
        onSaved?.(res.createProject.id);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the project.");
    }
  }

  const err = (k: keyof Form) =>
    touched && errors[k] ? (
      <p role="alert" className="text-xs text-destructive">{errors[k]}</p>
    ) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="p-code">Code</Label>
              <Input id="p-code" value={form.code} onChange={set("code")} disabled={codeLocked} maxLength={40} aria-invalid={touched && !!errors.code} />
              {err("code")}
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="p-name">Name</Label>
              <Input id="p-name" value={form.name} onChange={set("name")} maxLength={100} aria-invalid={touched && !!errors.name} />
              {err("name")}
            </div>
          </div>
          {codeLocked && <p className="text-xs text-muted-foreground">The code can&apos;t change once a project has tasks.</p>}
          <div className="space-y-2">
            <Label htmlFor="p-client">Client (optional)</Label>
            <Input id="p-client" value={form.clientName} onChange={set("clientName")} maxLength={100} />
            {err("clientName")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="p-start">Starts on</Label>
              <Input id="p-start" type="date" value={form.startsOn} onChange={set("startsOn")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-end">Ends on</Label>
              <Input id="p-end" type="date" value={form.endsOn} onChange={set("endsOn")} aria-invalid={touched && !!errors.endsOn} />
              {err("endsOn")}
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving..." : project ? "Save changes" : "Create project"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
