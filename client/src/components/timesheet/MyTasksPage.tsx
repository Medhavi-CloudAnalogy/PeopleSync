"use client";

import { useAllocatedProjects } from "@/hooks/projects/useProjects";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "./TimesheetStates";
import { panelClass } from "./timesheet-utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function MyTasksPage() {
  const query = useAllocatedProjects();
  const tasks = (query.data ?? []).flatMap((project) => project.tasks.map((task) => ({ project, task })));
  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <>
      <PageHeader title="My Tasks" description="Active tasks available for your allocated projects." />
      <section className={panelClass}>
        {tasks.length ? (
          <div className="overflow-x-auto">
            <Table containerClassName="rounded-none border-0 bg-transparent shadow-none" className="w-full min-w-[620px]">
              <TableHeader className="bg-muted/60 text-xs text-muted-foreground">
                <TableRow>
                  <TableHead className="px-4 py-3">Task</TableHead>
                  <TableHead className="px-4 py-3">Project</TableHead>
                  <TableHead className="px-4 py-3">Type</TableHead>
                  <TableHead className="px-4 py-3">Project role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map(({ project, task }) => (
                  <TableRow key={task.id}>
                    <TableCell className="whitespace-normal px-4 py-3 font-medium">
                      {task.name}
                      <span className="ml-2 text-xs text-muted-foreground">{task.code}</span>
                    </TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{project.name}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{task.kind.replace("_", " ")}</TableCell>
                    <TableCell className="whitespace-normal px-4 py-3">{project.role.toLowerCase()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <EmptyState title="No active tasks" detail="Tasks for your allocated projects will appear here." />
        )}
      </section>
    </>
  );
}
