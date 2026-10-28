"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import type { AllocatedProject } from "@/hooks/projects/useProjects";

const isInternal = (project: AllocatedProject) => project.clientName === "Internal Projects";

const inputClass =
  "h-8 w-full rounded-md border border-input bg-background pl-8 pr-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
    </div>
  );
}

// Two-panel picker: projects on the left, phase/tasks of the hovered or selected project on the right.
// Assigned projects expose only CBH/NBH; internal projects expose all their tasks.
export function TaskPicker({
  projects,
  loading,
  onPick,
  onClose,
}: {
  projects: AllocatedProject[];
  loading?: boolean;
  onPick: (taskId: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [projectSearch, setProjectSearch] = useState("");
  const [taskSearch, setTaskSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const sorted = useMemo(
    () => [...projects].sort((a, b) => Number(isInternal(a)) - Number(isInternal(b))),
    [projects],
  );
  const visible = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    return q ? sorted.filter((p) => `${p.name} ${p.code} ${p.clientName ?? ""}`.toLowerCase().includes(q)) : sorted;
  }, [sorted, projectSearch]);

  const active = visible.find((p) => p.id === activeId) ?? visible[0];
  const tasks = useMemo(() => {
    if (!active) return [];
    const base = isInternal(active) ? active.tasks : active.tasks.filter((t) => t.kind !== "LEARNING");
    const q = taskSearch.trim().toLowerCase();
    return q ? base.filter((t) => `${t.name} ${t.code}`.toLowerCase().includes(q)) : base;
  }, [active, taskSearch]);

  return (
    <div
      ref={ref}
      className="absolute left-0 top-full z-30 mt-1 grid w-[min(36rem,calc(100vw-2rem))] grid-cols-2 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg"
    >
      <div className="space-y-2 border-r border-border p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Projects</p>
        <SearchBox value={projectSearch} onChange={setProjectSearch} placeholder="Search" />
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {loading && <li className="px-2 py-3 text-xs text-muted-foreground">Loading…</li>}
          {!loading && visible.length === 0 && <li className="px-2 py-3 text-xs text-muted-foreground">No projects found</li>}
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onMouseEnter={() => setActiveId(p.id)}
                onClick={() => setActiveId(p.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm ${
                  active?.id === p.id ? "bg-primary/10 text-foreground" : "hover:bg-muted"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.code} · {p.clientName ?? "Project"}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-2 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Phase/Tasks</p>
        <SearchBox value={taskSearch} onChange={setTaskSearch} placeholder="Search phase/task" />
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {tasks.length === 0 && <li className="px-2 py-3 text-xs text-muted-foreground">No tasks</li>}
          {tasks.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onPick(t.id)}
                className="w-full rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
              >
                <span className="block truncate font-medium">{t.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{t.code}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
