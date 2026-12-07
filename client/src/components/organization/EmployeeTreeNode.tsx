"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, UserRound, Users } from "lucide-react";
import RoleGate from "@/components/auth/RoleGate";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import type { DirectoryEmployee } from "@/hooks/directory/useDirectory";
import { useEmployeeDirectory, useOrgChildren } from "@/hooks/directory/useDirectory";
import { useReassignManager } from "@/hooks/organization/useOrganization";
import { HR_ROLES } from "@/lib/roles";

type TreeNode = {
  employee: DirectoryEmployee;
  reportsCount: number;
  children?: TreeNode[];
};
type Filters = { departmentId?: string; locationId?: string; teamId?: string };

export default function EmployeeTreeNode({
  node,
  filters,
  expandAll,
  level = 0,
  initialExpanded = false,
}: {
  node: TreeNode;
  filters: Filters;
  expandAll: boolean;
  level?: number;
  initialExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(initialExpanded || expandAll);
  const previousExpandAll = useRef(expandAll);
  const childrenQuery = useOrgChildren(
    node.employee.id,
    expanded && !node.children?.length && node.reportsCount > 0,
    filters,
  );
  const children: TreeNode[] = node.children?.length ? node.children : childrenQuery.data ?? [];
  const employee = node.employee;

  useEffect(() => {
    if (previousExpandAll.current !== expandAll) {
      previousExpandAll.current = expandAll;
      setExpanded(expandAll);
    }
  }, [expandAll]);

  return (
    <div className={`org-tree-node${level > 0 ? " org-tree-child-node" : ""}`}>
      <article className="org-tree-card">
        <Link href={`/employees/${employee.id}`} className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
            {employee.firstName.slice(0, 1)}{employee.lastName.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-card-foreground">{employee.fullName}</span>
            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{employee.designation}</span>
            <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{employee.department}</span>
          </span>
        </Link>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-1.5 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="size-3" />
            {node.reportsCount} direct report{node.reportsCount === 1 ? "" : "s"}
          </span>
          <RoleGate allow={HR_ROLES}><ReassignEmployeeAction employee={employee} /></RoleGate>
        </div>
      </article>

      {node.reportsCount > 0 && (
        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          aria-label={expanded ? `Collapse ${employee.fullName}` : `Expand ${employee.fullName}`}
          aria-expanded={expanded}
          className="org-tree-toggle"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? <Minus /> : <Plus />}
        </Button>
      )}

      {expanded && childrenQuery.isLoading && children.length === 0 && (
        <div className="mt-3 text-xs text-muted-foreground">Loading reports…</div>
      )}
      {expanded && childrenQuery.isError && children.length === 0 && (
        <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void childrenQuery.refetch()}>
          Retry loading reports
        </Button>
      )}
      {expanded && children.length > 0 && (
        <>
          <div className="org-tree-connector-down" aria-hidden="true" />
          <div className="org-tree-children">
            {children.map((child) => (
              <EmployeeTreeNode
                key={child.employee.id}
                node={child}
                filters={filters}
                expandAll={expandAll}
                level={level + 1}
              />
            ))}
          </div>
        </>
      )}
      {expanded && node.reportsCount > 0 && !childrenQuery.isLoading && !childrenQuery.isError && children.length === 0 && (
        <p className="mt-3 text-xs text-muted-foreground">No reports match the selected filters.</p>
      )}
      {node.reportsCount === 0 && (
        <span className="sr-only"><UserRound /> No direct reports</span>
      )}
    </div>
  );
}

function ReassignEmployeeAction({ employee }: { employee: DirectoryEmployee }) {
  const [open, setOpen] = useState(false);
  const [managerId, setManagerId] = useState(employee.manager?.id ?? "");
  const [secondaryManagerId, setSecondaryManagerId] = useState(employee.secondaryManager?.id ?? "");
  const [effectiveAt, setEffectiveAt] = useState("");
  const [reason, setReason] = useState("");
  const people = useEmployeeDirectory({ pageSize: 100, status: "ACTIVE" });
  const reassign = useReassignManager();

  return (
    <>
      <Button type="button" variant="outline" size="xs" onClick={() => setOpen(true)}>Reassign</Button>
      <Dialog open={open} onOpenChange={(value) => { setOpen(value); reassign.reset(); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reassign {employee.fullName}</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            reassign.mutate({
              employeeId: employee.id,
              managerId: managerId || null,
              secondaryManagerId: secondaryManagerId || null,
              effectiveAt: effectiveAt || undefined,
              reason: reason || undefined,
            }, { onSuccess: () => setOpen(false) });
          }}>
            <div className="space-y-2">
              <Label htmlFor={`tree-manager-${employee.id}`}>Reporting manager</Label>
              <NativeSelect id={`tree-manager-${employee.id}`} value={managerId} onChange={(event) => setManagerId(event.target.value)} className="w-full">
                <option value="">No manager</option>
                {people.data?.items.filter((person) => person.id !== employee.id).map((person) => (
                  <option key={person.id} value={person.id}>{person.fullName}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`tree-secondary-${employee.id}`}>Dotted-line manager</Label>
              <NativeSelect id={`tree-secondary-${employee.id}`} value={secondaryManagerId} onChange={(event) => setSecondaryManagerId(event.target.value)} className="w-full">
                <option value="">None</option>
                {people.data?.items.filter((person) => person.id !== employee.id && person.id !== managerId).map((person) => (
                  <option key={person.id} value={person.id}>{person.fullName}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`tree-effective-${employee.id}`}>Effective date</Label>
              <Input id={`tree-effective-${employee.id}`} type="date" value={effectiveAt} onChange={(event) => setEffectiveAt(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`tree-reason-${employee.id}`}>Reason</Label>
              <Input id={`tree-reason-${employee.id}`} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
            {reassign.isError && <p role="alert" className="text-sm text-destructive">{reassign.error.message}</p>}
            <Button type="submit" className="w-full" disabled={reassign.isPending}>
              {reassign.isPending ? "Saving..." : "Save manager assignment"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
