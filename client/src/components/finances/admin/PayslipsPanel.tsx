"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDeletePayslip, usePublishPayslip } from "@/hooks/finances/useEmployeeFinance";
import type { Payslip } from "@/hooks/finances/useFinances";
import { formatAmount, monthName } from "@/lib/finances";
import { ConfirmDialog, FormError, LinesEditor, PanelHeader, emptyLine, filledRows, rowsTotal, type LineRow } from "./shared";

const toRows = (lines: { name: string; amount: number }[]): LineRow[] =>
  lines.map((l) => ({ name: l.name, amount: String(l.amount) }));

const DEFAULT_EARNINGS: LineRow[] = [{ name: "Basic", amount: "" }, { name: "HRA", amount: "" }];

function PublishDialog({
  employeeId,
  payslips,
  editing,
  onClose,
}: {
  employeeId: string;
  payslips: Payslip[];
  editing: Payslip | null;
  onClose: () => void;
}) {
  // A new payslip starts from the latest one, since most lines repeat month to month
  const seed = editing ?? payslips[0] ?? null;
  const now = new Date();
  const [year, setYear] = useState(editing?.year ?? now.getFullYear());
  const [month, setMonth] = useState(editing?.month ?? now.getMonth() + 1);
  const [workingDays, setWorkingDays] = useState(String(seed?.totalWorkingDays ?? 30));
  const [lopDays, setLopDays] = useState(String(editing?.lossOfPayDays ?? 0));
  const [earnings, setEarnings] = useState<LineRow[]>(seed ? toRows(seed.earnings) : DEFAULT_EARNINGS);
  const [contributions, setContributions] = useState<LineRow[]>(seed ? toRows(seed.contributions) : [emptyLine()]);
  const publish = usePublishPayslip(employeeId);

  const earn = filledRows(earnings);
  const contrib = filledRows(contributions);
  const net = Math.round((rowsTotal(earn) - rowsTotal(contrib)) * 100) / 100;
  const replacing = !editing && payslips.some((p) => p.year === year && p.month === month);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    publish.mutate(
      {
        year,
        month,
        totalWorkingDays: Number(workingDays),
        lossOfPayDays: Number(lopDays) || 0,
        earnings: earn.map((r) => ({ name: r.name, amount: Number(r.amount) })),
        contributions: contrib.map((r) => ({ name: r.name, amount: Number(r.amount) })),
      },
      {
        onSuccess: () => {
          toast.success(`Payslip for ${monthName(month)} ${year} published.`);
          onClose();
        },
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit payslip, ${monthName(editing.month)} ${editing.year}` : "Publish payslip"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="ps-year">Year</Label>
              <Input id="ps-year" type="number" min={2000} max={2100} required disabled={!!editing} value={year} onChange={(e) => setYear(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ps-month">Month</Label>
              <NativeSelect id="ps-month" className="w-full" disabled={!!editing} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{monthName(i + 1)}</option>)}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ps-days">Working days</Label>
              <Input id="ps-days" type="number" min={0} max={31} step="0.5" required value={workingDays} onChange={(e) => setWorkingDays(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ps-lop">Loss of pay days</Label>
              <Input id="ps-lop" type="number" min={0} max={31} step="0.5" value={lopDays} onChange={(e) => setLopDays(e.target.value)} />
            </div>
          </div>

          {replacing && (
            <p role="status" className="rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm">
              A payslip for {monthName(month)} {year} already exists. Publishing will replace it.
            </p>
          )}

          <LinesEditor label="Earnings" rows={earnings} onChange={setEarnings} amountLabel="Amount" addLabel="Add earning" />
          <LinesEditor label="Contributions" rows={contributions} onChange={setContributions} amountLabel="Amount" addLabel="Add contribution" />

          <dl className="grid grid-cols-3 gap-3 rounded-md bg-muted px-3 py-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Total earnings</dt><dd className="font-medium">{formatAmount(rowsTotal(earn))}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Total contributions</dt><dd className="font-medium">{formatAmount(rowsTotal(contrib))}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Net pay</dt><dd className="font-semibold">{formatAmount(net)}</dd></div>
          </dl>

          <FormError error={publish.error} />
          <Button type="submit" className="w-full" disabled={publish.isPending || earn.length === 0}>
            {publish.isPending ? "Publishing..." : editing ? "Save changes" : "Publish payslip"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PayslipsPanel({ employeeId, payslips }: { employeeId: string; payslips: Payslip[] }) {
  const [dialog, setDialog] = useState<{ editing: Payslip | null } | null>(null);
  const [deleting, setDeleting] = useState<Payslip | null>(null);
  const remove = useDeletePayslip();

  return (
    <div className="space-y-5">
      <PanelHeader
        title="Payslips"
        description="Published payslips are visible to the employee straight away. Publishing a month again replaces it."
        action={<Button type="button" size="sm" onClick={() => setDialog({ editing: null })}>Publish payslip</Button>}
      />

      {payslips.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payslips published yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium">Period</th>
                <th className="px-4 py-2 text-right font-medium">Payable days</th>
                <th className="px-4 py-2 text-right font-medium">Earnings</th>
                <th className="px-4 py-2 text-right font-medium">Contributions</th>
                <th className="px-4 py-2 text-right font-medium">Net pay</th>
                <th className="px-4 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {payslips.map((p) => {
                const label = `${monthName(p.month)} ${p.year}`;
                return (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-2 font-medium">{label}</td>
                    <td className="px-4 py-2 text-right">{p.payableDays}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(p.totalEarnings)}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(p.totalContributions)}</td>
                    <td className="px-4 py-2 text-right font-semibold">{formatAmount(p.netPay)}</td>
                    <td className="px-4 py-2 text-right">
                      <Button type="button" variant="ghost" size="icon" aria-label={`Edit payslip ${label}`} onClick={() => setDialog({ editing: p })}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Delete payslip ${label}`} onClick={() => setDeleting(p)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog && (
        <PublishDialog
          key={dialog.editing?.id ?? "new"}
          employeeId={employeeId}
          payslips={payslips}
          editing={dialog.editing}
          onClose={() => setDialog(null)}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
            remove.reset();
          }
        }}
        title="Delete payslip"
        description={deleting ? `Delete the payslip for ${monthName(deleting.month)} ${deleting.year}? The employee will no longer see it.` : ""}
        confirmLabel="Delete payslip"
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Payslip deleted.");
              setDeleting(null);
            },
          })
        }
      />
    </div>
  );
}
