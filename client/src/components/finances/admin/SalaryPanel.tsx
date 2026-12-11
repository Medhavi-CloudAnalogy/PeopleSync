"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAddSalaryRevision, useRemoveSalaryRevision } from "@/hooks/finances/useEmployeeFinance";
import type { SalaryRevision } from "@/hooks/finances/useFinances";
import { formatDate, formatINR } from "@/lib/finances";
import { ConfirmDialog, FormError, LinesEditor, PanelHeader, filledRows, rowsTotal, type LineRow } from "./shared";

const DEFAULT_ROWS: LineRow[] = [
  { name: "Basic", amount: "" },
  { name: "HRA", amount: "" },
  { name: "Special Allowance", amount: "" },
];

function AddRevisionDialog({ employeeId, onClose }: { employeeId: string; onClose: () => void }) {
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [rows, setRows] = useState<LineRow[]>(DEFAULT_ROWS);
  const add = useAddSalaryRevision(employeeId);
  const filled = filledRows(rows);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate(
      { effectiveFrom, components: filled.map((r) => ({ name: r.name, annualAmount: Number(r.amount) })) },
      {
        onSuccess: () => {
          toast.success("Salary revision added.");
          onClose();
        },
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add salary revision</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rev-date">Effective from</Label>
            <Input id="rev-date" type="date" required value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
          </div>
          <LinesEditor label="Components" rows={rows} onChange={setRows} amountLabel="Annual amount" addLabel="Add component" />
          <p className="text-sm">
            Annual total: <strong>{formatINR(rowsTotal(filled))}</strong>
          </p>
          <FormError error={add.error} />
          <Button type="submit" className="w-full" disabled={add.isPending || filled.length === 0}>
            {add.isPending ? "Saving..." : "Add revision"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SalaryPanel({ employeeId, revisions }: { employeeId: string; revisions: SalaryRevision[] }) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<SalaryRevision | null>(null);
  const remove = useRemoveSalaryRevision();

  return (
    <div className="space-y-5">
      <PanelHeader
        title="Salary"
        description="Each revision applies from its effective date. The newest one already in effect is the current salary."
        action={<Button type="button" size="sm" onClick={() => setAdding(true)}>Add revision</Button>}
      />

      {revisions.length === 0 && <p className="text-sm text-muted-foreground">No salary revisions on file.</p>}

      <div className="space-y-4">
        {revisions.map((r) => (
          <section key={r.id} aria-label={`Revision effective ${formatDate(r.effectiveFrom)}`} className="rounded-md border border-border">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-sm font-semibold">Effective {formatDate(r.effectiveFrom)}</h3>
                {r.isCurrent && (
                  <span className="rounded-sm bg-cyan-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Current</span>
                )}
                <span className="text-sm text-muted-foreground">{formatINR(r.annualAmount)} / annum</span>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove revision effective ${formatDate(r.effectiveFrom)}`} onClick={() => setRemoving(r)}>
                <Trash2 className="size-4" />
              </Button>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Component</th>
                  <th className="px-4 py-2 text-right font-medium">Annual</th>
                </tr>
              </thead>
              <tbody>
                {r.components.map((c) => (
                  <tr key={c.name} className="border-t border-border">
                    <td className="px-4 py-2">{c.name}</td>
                    <td className="px-4 py-2 text-right">{formatINR(c.annualAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>

      {adding && <AddRevisionDialog employeeId={employeeId} onClose={() => setAdding(false)} />}

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null);
            remove.reset();
          }
        }}
        title="Remove salary revision"
        description={removing ? `Remove the revision effective ${formatDate(removing.effectiveFrom)}? The employee will no longer see it.` : ""}
        confirmLabel="Remove revision"
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, {
            onSuccess: () => {
              toast.success("Salary revision removed.");
              setRemoving(null);
            },
          })
        }
      />
    </div>
  );
}
