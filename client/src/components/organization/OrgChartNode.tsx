"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, UserRound, Users } from "lucide-react";
import RoleGate from "@/components/auth/RoleGate";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useOrgChildren, useEmployeeDirectory, type DirectoryEmployee } from "@/hooks/directory/useDirectory";
import { useReassignManager } from "@/hooks/organization/useOrganization";
import { HR_ROLES } from "@/lib/roles";

type Filters = { departmentId?: string; locationId?: string; teamId?: string };
type ChartNode = { employee: DirectoryEmployee; reportsCount: number; children?: ChartNode[] };

export default function OrgChartNode({
  node,
  filters,
  expandAll,
  onRegister,
}: {
  node: ChartNode;
  filters: Filters;
  expandAll: boolean;
  onRegister: (employee: DirectoryEmployee, level: number) => void;
}) {
  return <Node node={node} level={0} filters={filters} expandAll={expandAll} onRegister={onRegister} />;
}

function Node({
  node,
  level,
  filters,
  expandAll,
  onRegister,
}: {
  node: ChartNode;
  level: number;
  filters: Filters;
  expandAll: boolean;
  onRegister: (employee: DirectoryEmployee, level: number) => void;
}) {
  const [expanded, setExpanded] = useState(expandAll || (node.children?.length ?? 0) > 0);
  const [assignOpen, setAssignOpen] = useState(false);
  const [managerId, setManagerId] = useState(node.employee.manager?.id ?? "");
  const [secondaryManagerId, setSecondaryManagerId] = useState(node.employee.secondaryManager?.id ?? "");
  const [effectiveAt, setEffectiveAt] = useState("");
  const [reason, setReason] = useState("");
  const children = useOrgChildren(
    node.employee.id,
    expanded && (node.children?.length ?? 0) === 0 && node.reportsCount > 0,
    filters,
  );
  const people = useEmployeeDirectory({ pageSize: 100, status: "ACTIVE" });
  const reassign = useReassignManager();
  const renderedChildren = node.children?.length ? node.children : children.data ?? [];
  const visibleTeamSize = useMemo(() => countLoaded(node, renderedChildren), [node, renderedChildren]);

  useEffect(() => onRegister(node.employee, level), [node.employee, level, onRegister]);
  useEffect(() => setExpanded(expandAll), [expandAll]);

  return (
    <li>
      <div className="flex w-full max-w-xl items-center gap-3 rounded-lg border bg-card p-3 shadow-sm">
        {node.reportsCount > 0 ? (
          <Button type="button" variant="ghost" size="icon" aria-label={expanded ? `Collapse ${node.employee.fullName}` : `Expand ${node.employee.fullName}`} onClick={() => setExpanded((value) => !value)}>
            {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          </Button>
        ) : <span className="size-9" />}
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><UserRound className="size-4" /></div>
        <Link href={`/employees/${node.employee.id}`} className="min-w-0 flex-1">
          <p className="truncate font-medium">{node.employee.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{node.employee.designation} · {node.employee.department}</p>
          <p className="truncate text-xs text-muted-foreground">{node.employee.location}{node.employee.team ? ` · ${node.employee.team}` : ""}</p>
        </Link>
        <div className="text-right text-xs text-muted-foreground">
          <p className="inline-flex items-center gap-1"><Users className="size-3" />{node.reportsCount} direct</p>
          {expanded && visibleTeamSize > 0 && <p>{visibleTeamSize} loaded</p>}
        </div>
        <RoleGate allow={HR_ROLES}>
          <Button type="button" size="sm" variant="outline" onClick={() => setAssignOpen(true)}>Reassign</Button>
        </RoleGate>
      </div>

      {expanded && (
        <ul className="ml-6 mt-3 space-y-3 border-l border-border pl-5 sm:ml-10">
          {children.isLoading && <li className="text-sm text-muted-foreground">Loading reports…</li>}
          {renderedChildren.map((child) => (
            <Node key={child.employee.id} node={child as ChartNode} level={level + 1} filters={filters} expandAll={expandAll} onRegister={onRegister} />
          ))}
          {node.reportsCount === 0 && <li className="text-xs text-muted-foreground">No direct reports.</li>}
        </ul>
      )}

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reassign {node.employee.fullName}</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            reassign.mutate({
              employeeId: node.employee.id,
              managerId: managerId || null,
              secondaryManagerId: secondaryManagerId || null,
              effectiveAt: effectiveAt || undefined,
              reason: reason || undefined,
            }, { onSuccess: () => setAssignOpen(false) });
          }}>
            <div className="space-y-2">
              <Label htmlFor={`manager-${node.employee.id}`}>Reporting manager</Label>
              <NativeSelect id={`manager-${node.employee.id}`} value={managerId} onChange={(event) => setManagerId(event.target.value)} className="w-full">
                <option value="">No manager</option>
                {people.data?.items.filter((employee) => employee.id !== node.employee.id).map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName}</option>)}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`secondary-${node.employee.id}`}>Dotted-line manager</Label>
              <NativeSelect id={`secondary-${node.employee.id}`} value={secondaryManagerId} onChange={(event) => setSecondaryManagerId(event.target.value)} className="w-full">
                <option value="">None</option>
                {people.data?.items.filter((employee) => employee.id !== node.employee.id && employee.id !== managerId).map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName}</option>)}
              </NativeSelect>
            </div>
            <div className="space-y-2"><Label htmlFor={`effective-${node.employee.id}`}>Effective date</Label><Input id={`effective-${node.employee.id}`} type="date" value={effectiveAt} onChange={(event) => setEffectiveAt(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor={`reason-${node.employee.id}`}>Reason</Label><Input id={`reason-${node.employee.id}`} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></div>
            {reassign.isError && <p role="alert" className="text-sm text-destructive">{reassign.error.message}</p>}
            <Button type="submit" className="w-full" disabled={reassign.isPending}>{reassign.isPending ? "Saving..." : "Save manager assignment"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </li>
  );
}

const countLoaded = (node: ChartNode, children = node.children ?? []): number =>
  children.reduce((count, child) => count + 1 + countLoaded(child), 0);
