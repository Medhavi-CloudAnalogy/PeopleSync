"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const FIELD_CLASS =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {error instanceof Error && error.message ? error.message : "Something went wrong."}
    </p>
  );
}

export function PanelHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending,
  error,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  error?: unknown;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{description}</p>
        <FormError error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={onConfirm}>
            {pending ? "Working..." : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export type LineRow = { name: string; amount: string };

export const emptyLine = (): LineRow => ({ name: "", amount: "" });

export const rowsTotal = (rows: LineRow[]) =>
  Math.round(rows.reduce((t, r) => t + (Number(r.amount) || 0), 0) * 100) / 100;

// A row counts once it has an amount. Name-only rows are the pre-filled templates (Basic, HRA...) nobody filled in,
// so they are dropped rather than sent as zero. An amount with no name is kept so the server can reject it.
export const filledRows = (rows: LineRow[]) => rows.filter((r) => r.amount.trim() !== "");

// Editable list of name + amount rows, used for salary components and payslip earnings/contributions.
export function LinesEditor({
  label,
  rows,
  onChange,
  amountLabel,
  addLabel,
}: {
  label: string;
  rows: LineRow[];
  onChange: (rows: LineRow[]) => void;
  amountLabel: string;
  addLabel: string;
}) {
  const update = (i: number, patch: Partial<LineRow>) => onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            aria-label={`${label} name ${i + 1}`}
            placeholder="Name"
            value={row.name}
            onChange={(e) => update(i, { name: e.target.value })}
          />
          <Input
            aria-label={`${label} ${amountLabel.toLowerCase()} ${i + 1}`}
            placeholder={amountLabel}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className="w-36 shrink-0"
            value={row.amount}
            onChange={(e) => update(i, { amount: e.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${label} row ${i + 1}`}
            onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, emptyLine()])}>
        <Plus className="size-3.5" /> {addLabel}
      </Button>
    </fieldset>
  );
}
