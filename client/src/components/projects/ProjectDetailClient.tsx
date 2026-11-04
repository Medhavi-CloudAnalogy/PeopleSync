"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import RoleGate from "@/components/auth/RoleGate";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useProject, useSetProjectStatus, type Project } from "@/hooks/projects/useProjects";
import ProjectFormDialog from "./ProjectFormDialog";
import ProjectMembersCard from "./ProjectMembersCard";
import ProjectTasksCard from "./ProjectTasksCard";
import { PROJECT_MANAGE_ROLES, ProjectStatusBadge, STATUS_LABEL, formatDate } from "./project-utils";

function BackLink() {
  return <Link href="/projects" className="text-sm text-muted-foreground hover:text-foreground">← Back to projects</Link>;
}

export default function ProjectDetailClient({ id }: { id: string }) {
  const { data: project, isLoading, isError, error, refetch } = useProject(id);
  const setStatus = useSetProjectStatus();
  const [editing, setEditing] = useState(false);

  async function changeStatus(status: Project["status"]) {
    try {
      await setStatus.mutateAsync({ id, status });
      toast.success(`Project marked ${STATUS_LABEL[status].toLowerCase()}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not change the status.");
    }
  }

  const shell = (children: React.ReactNode) => (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
  );

  if (isLoading) return shell(<ListSkeleton label="Loading project" />);

  if (isError || !project) {
    const forbidden = error instanceof Error && /forbidden/i.test(error.message);
    return shell(
      <>
        <BackLink />
        <div role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm">
          <p className="font-medium text-destructive">
            {forbidden ? "You don't have access to this project." : isError ? "Could not load this project." : "Project not found."}
          </p>
          {isError && !forbidden && <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>Retry</Button>}
        </div>
      </>,
    );
  }

  return shell(
    <>
      <BackLink />
      <PageHeader
        title={project.name}
        description={`${project.code}${project.clientName ? ` · ${project.clientName}` : ""}`}
        actions={
          <RoleGate allow={[...PROJECT_MANAGE_ROLES]}>
            <NativeSelect
              aria-label="Project status"
              value={project.status}
              disabled={setStatus.isPending}
              onChange={(e) => changeStatus(e.target.value as Project["status"])}
            >
              {(Object.keys(STATUS_LABEL) as Project["status"][]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </NativeSelect>
            <Button variant="outline" onClick={() => setEditing(true)}>Edit project</Button>
          </RoleGate>
        }
      />
      <Card>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div><dt className="text-muted-foreground">Status</dt><dd className="mt-1"><ProjectStatusBadge status={project.status} /></dd></div>
            <div><dt className="text-muted-foreground">Client</dt><dd className="mt-1">{project.clientName ?? "-"}</dd></div>
            <div><dt className="text-muted-foreground">Starts</dt><dd className="mt-1">{formatDate(project.startsOn)}</dd></div>
            <div><dt className="text-muted-foreground">Ends</dt><dd className="mt-1">{formatDate(project.endsOn)}</dd></div>
          </dl>
          <dl className="mt-4 grid grid-cols-1 gap-4 border-t pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Created</dt>
              <dd className="mt-1">{formatDate(project.createdAt)} by {project.createdBy ?? "-"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Last updated</dt>
              <dd className="mt-1">{formatDate(project.updatedAt)} by {project.updatedBy ?? "-"}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      <ProjectMembersCard project={project} />
      <ProjectTasksCard project={project} />
      {editing && <ProjectFormDialog open onOpenChange={(v) => !v && setEditing(false)} project={project} />}
    </>,
  );
}
