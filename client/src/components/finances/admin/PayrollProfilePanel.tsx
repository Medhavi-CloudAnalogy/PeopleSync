"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import {
  useSetPayrollProfile,
  type PayrollProfile,
  type PayrollProfileInput,
} from "@/hooks/finances/useEmployeeFinance";
import type { PayCycle, PaymentMode, TaxRegime } from "@/hooks/finances/useFinances";
import { PAYMENT_MODE_LABEL, PAY_CYCLE_LABEL } from "@/lib/finances";
import { FormError, PanelHeader } from "./shared";

type FormState = {
  paymentMode: PaymentMode;
  payCycle: PayCycle;
  taxRegime: TaxRegime;
  bankBranch: string;
  pfEnabled: boolean;
  pfNumber: string;
  uan: string;
  pfJoinedAt: string;
  pfAccountName: string;
  esiEligible: boolean;
  esiNumber: string;
  lwfEnabled: boolean;
};

const fromProfile = (p: PayrollProfile | null): FormState => ({
  paymentMode: p?.paymentMode ?? "BANK_TRANSFER",
  payCycle: p?.payCycle ?? "MONTHLY",
  taxRegime: p?.taxRegime ?? "NEW",
  bankBranch: p?.bankBranch ?? "",
  pfEnabled: p?.pfEnabled ?? false,
  pfNumber: p?.pfNumber ?? "",
  uan: p?.uan ?? "",
  pfJoinedAt: p?.pfJoinedAt ?? "",
  pfAccountName: p?.pfAccountName ?? "",
  esiEligible: p?.esiEligible ?? false,
  esiNumber: p?.esiNumber ?? "",
  lwfEnabled: p?.lwfEnabled ?? false,
});

// Blank text clears the stored value; the server treats null as "clear".
const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());

export function toProfileInput(f: FormState): PayrollProfileInput {
  return {
    paymentMode: f.paymentMode,
    payCycle: f.payCycle,
    taxRegime: f.taxRegime,
    bankBranch: blankToNull(f.bankBranch),
    pfEnabled: f.pfEnabled,
    pfNumber: blankToNull(f.pfNumber),
    uan: blankToNull(f.uan),
    pfJoinedAt: blankToNull(f.pfJoinedAt),
    pfAccountName: blankToNull(f.pfAccountName),
    esiEligible: f.esiEligible,
    esiNumber: blankToNull(f.esiNumber),
    lwfEnabled: f.lwfEnabled,
  };
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export default function PayrollProfilePanel({ employeeId, profile }: { employeeId: string; profile: PayrollProfile | null }) {
  const [form, setForm] = useState(() => fromProfile(profile));
  const save = useSetPayrollProfile(employeeId);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate(toProfileInput(form), { onSuccess: () => toast.success("Payroll profile saved.") });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PanelHeader title="Payroll profile" description="How this employee is paid, and their statutory registrations." />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="pp-mode">Payment mode</Label>
          <NativeSelect id="pp-mode" className="w-full" value={form.paymentMode} onChange={(e) => set("paymentMode", e.target.value as PaymentMode)}>
            {Object.entries(PAYMENT_MODE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pp-cycle">Pay cycle</Label>
          <NativeSelect id="pp-cycle" className="w-full" value={form.payCycle} onChange={(e) => set("payCycle", e.target.value as PayCycle)}>
            {Object.entries(PAY_CYCLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pp-regime">Tax regime</Label>
          <NativeSelect id="pp-regime" className="w-full" value={form.taxRegime} onChange={(e) => set("taxRegime", e.target.value as TaxRegime)}>
            <option value="NEW">New regime</option>
            <option value="OLD">Old regime</option>
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pp-branch">Bank branch</Label>
          <Input id="pp-branch" maxLength={100} value={form.bankBranch} onChange={(e) => set("bankBranch", e.target.value)} />
        </div>
      </section>

      <section className="space-y-4 border-t border-border/80 pt-5">
        <h3 className="text-sm font-semibold">Provident fund (PF)</h3>
        <Check id="pp-pf" label="PF enabled" checked={form.pfEnabled} onChange={(v) => set("pfEnabled", v)} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="pp-pfno">PF number</Label>
            <Input id="pp-pfno" maxLength={30} value={form.pfNumber} onChange={(e) => set("pfNumber", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pp-uan">Universal account number (UAN)</Label>
            <Input id="pp-uan" inputMode="numeric" maxLength={12} placeholder="12 digits" value={form.uan} onChange={(e) => set("uan", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pp-pfdate">PF join date</Label>
            <Input id="pp-pfdate" type="date" value={form.pfJoinedAt} onChange={(e) => set("pfJoinedAt", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pp-pfname">Name on the PF account</Label>
            <Input id="pp-pfname" maxLength={100} value={form.pfAccountName} onChange={(e) => set("pfAccountName", e.target.value)} />
          </div>
        </div>
      </section>

      <section className="space-y-4 border-t border-border/80 pt-5">
        <h3 className="text-sm font-semibold">Employee state insurance (ESI) and welfare fund (LWF)</h3>
        <div className="flex flex-wrap gap-6">
          <Check id="pp-esi" label="ESI eligible" checked={form.esiEligible} onChange={(v) => set("esiEligible", v)} />
          <Check id="pp-lwf" label="LWF enabled" checked={form.lwfEnabled} onChange={(v) => set("lwfEnabled", v)} />
        </div>
        <div className="max-w-xs space-y-2">
          <Label htmlFor="pp-esino">ESI number</Label>
          <Input id="pp-esino" maxLength={30} value={form.esiNumber} onChange={(e) => set("esiNumber", e.target.value)} />
        </div>
      </section>

      <FormError error={save.error} />
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? "Saving..." : "Save payroll profile"}
      </Button>
    </form>
  );
}
