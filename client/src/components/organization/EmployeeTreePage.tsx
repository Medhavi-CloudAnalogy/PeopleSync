"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { LocateFixed, Minus, Plus, RotateCcw, Search } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmployeeTreeNode from "@/components/organization/EmployeeTreeNode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useEmployeeDirectory, useOrgRoots } from "@/hooks/directory/useDirectory";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useLocations } from "@/hooks/organization/useLocations";
import { useTeams } from "@/hooks/organization/useTeams";

const INITIAL_ZOOM = 0.72;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 1.5;

export default function EmployeeTreePage() {
  const dragRef = useRef<{ pointerId: number; x: number; y: number; panX: number; panY: number } | null>(null);
  const [departmentId, setDepartmentId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedRootId, setSelectedRootId] = useState<string>();
  const [expandAll, setExpandAll] = useState(false);
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const filters = {
    departmentId: departmentId || undefined,
    locationId: locationId || undefined,
    teamId: teamId || undefined,
  };
  const roots = useOrgRoots({ ...filters, rootId: selectedRootId });
  const matches = useEmployeeDirectory({ pageSize: 10, search: search || undefined, ...filters });
  const departments = useDepartments({ pageSize: 100 });
  const locations = useLocations({ pageSize: 100 });
  const teams = useTeams({ pageSize: 100, departmentId: departmentId || undefined });

  const setZoomBy = (amount: number) => {
    setZoom((value) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((value + amount).toFixed(2)))));
  };
  const handleWheel = (event: React.WheelEvent<HTMLElement>) => {
    if (event.deltaY === 0) return;
    event.preventDefault();
    const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? event.deltaY * 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? event.deltaY * event.currentTarget.clientHeight
        : event.deltaY;
    const factor = Math.exp(-delta * 0.001);
    setZoom((value) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value * factor)));
  };
  const resetView = () => {
    setZoom(INITIAL_ZOOM);
    setPan({ x: 0, y: 0 });
  };
  const resetRoot = () => {
    setSelectedRootId(undefined);
    resetView();
  };
  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("a, button, input, select")) return;
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setPan({ x: drag.panX + event.clientX - drag.x, y: drag.panY + event.clientY - drag.y });
  };
  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <nav aria-label="Organization pages" className="flex gap-6 border-b border-border text-sm">
        <Link href="/org/employees/directory" className="px-1 pb-3 text-muted-foreground hover:text-foreground">
          Employee Directory
        </Link>
        <Link href="/org/employees/tree" aria-current="page" className="border-b-2 border-primary px-1 pb-3 font-medium text-foreground">
          Organization Tree
        </Link>
      </nav>

      <PageHeader
        title="Organization tree"
        description="Explore reporting relationships. Expand employees, then drag the canvas to navigate."
        actions={(
          <Button variant="outline" onClick={() => setExpandAll((value) => !value)}>
            {expandAll ? "Collapse all" : "Expand all"}
          </Button>
        )}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search employee in tree"
            className="pl-9"
            placeholder="Search employee"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-md border border-border bg-popover p-1 shadow-xl">
              {matches.data?.items.map((employee) => (
                <button
                  key={employee.id}
                  type="button"
                  className="block w-full rounded px-3 py-2 text-left hover:bg-muted"
                  onClick={() => {
                    setSelectedRootId(employee.id);
                    setSearch("");
                    resetView();
                  }}
                >
                  <span className="block text-sm font-medium">{employee.fullName}</span>
                  <span className="block text-xs text-muted-foreground">{employee.designation} · {employee.department}</span>
                </button>
              ))}
              {matches.data && matches.data.items.length === 0 && (
                <p className="px-3 py-2 text-sm text-muted-foreground">No employees found.</p>
              )}
            </div>
          )}
        </div>
        <NativeSelect aria-label="Filter tree by department" value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); setTeamId(""); setSelectedRootId(undefined); resetView(); }}>
          <option value="">All departments</option>
          {departments.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter tree by location" value={locationId} onChange={(event) => { setLocationId(event.target.value); setSelectedRootId(undefined); resetView(); }}>
          <option value="">All locations</option>
          {locations.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter tree by team" value={teamId} onChange={(event) => { setTeamId(event.target.value); setSelectedRootId(undefined); resetView(); }}>
          <option value="">All teams</option>
          {teams.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </NativeSelect>
        {selectedRootId && (
          <Button variant="outline" className="gap-2" onClick={resetRoot}>
            <LocateFixed className="size-4" />Top of the Org
          </Button>
        )}
      </div>

      {search && matches.data?.items.length ? (
        <p className="text-xs text-muted-foreground">Choose a search result to center the tree on that employee.</p>
      ) : null}
      {roots.isLoading && <p role="status" className="text-sm text-muted-foreground">Loading organization tree…</p>}
      {roots.isError && (
        <p role="alert" className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">
          Could not load the organization tree.
        </p>
      )}
      {roots.data && roots.data.length === 0 && (
        <p className="rounded-md border border-border bg-card p-6 text-sm text-muted-foreground">
          No employees match these hierarchy filters.
        </p>
      )}
      {roots.data && roots.data.length > 0 && (
        <section
          aria-label="Expandable employee hierarchy. Drag to pan."
          className={`org-tree-canvas rounded-lg border border-border ${dragging ? "is-dragging" : ""}`}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onWheel={handleWheel}
        >
          <div className="org-tree-zoom-controls" aria-label="Tree zoom controls">
            <Button type="button" size="icon" variant="outline" aria-label="Zoom in" onClick={() => setZoomBy(0.1)} disabled={zoom >= MAX_ZOOM}>
              <Plus />
            </Button>
            <Button type="button" size="icon" variant="outline" aria-label="Zoom out" onClick={() => setZoomBy(-0.1)} disabled={zoom <= MIN_ZOOM}>
              <Minus />
            </Button>
            <Button type="button" size="icon" variant="outline" aria-label="Reset tree position and zoom" onClick={resetView}>
              <RotateCcw />
            </Button>
          </div>
          <div
            className="org-tree-content"
            style={{ transform: `translate(calc(-50% + ${pan.x}px), ${pan.y}px) scale(${zoom})` }}
          >
            <div className="org-tree-forest">
              {roots.data.map((node) => (
                <EmployeeTreeNode key={node.employee.id} node={node} filters={filters} expandAll={expandAll} initialExpanded />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
