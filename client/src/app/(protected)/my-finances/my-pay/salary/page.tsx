"use client";

import { useState } from "react";
import { ChevronRight, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMySalary, type SalaryRevision } from "@/hooks/finances/useFinances";
import { FinanceEmpty, FinanceError, FinanceLoading, errorMessage } from "@/components/finances/FinanceStates";
import { PAY_CYCLE_LABEL, formatDate, formatINR } from "@/lib/finances";

function Revision({ revision, isLast }: { revision: SalaryRevision; isLast: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!isLast && <span aria-hidden="true" className="absolute left-[17px] top-9 bottom-0 w-px bg-border" />}
      <span className="z-[1] flex size-9 shrink-0 items-center justify-center rounded-full bg-[#8b5cf6]/80 text-white">
        <TrendingUp className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3 pt-1.5">
          <h3 className="text-base font-medium">Salary Revision</h3>
          <span className="text-sm text-muted-foreground">Effective {formatDate(revision.effectiveFrom)}</span>
          {revision.isCurrent && (
            <span className="rounded-sm bg-cyan-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Current
            </span>
          )}
        </div>

        <div className="mt-3 rounded-md border border-border bg-background">
          <div className="flex items-center gap-4 px-4 py-4 sm:px-6">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={open ? "Hide salary breakdown" : "Show salary breakdown"}
              className="text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className={cn("size-5 transition-transform", open && "rotate-90")} />
            </button>
            <div>
              <div className="text-[11px] font-medium uppercase text-muted-foreground">Regular salary</div>
              <div className="mt-1 text-base font-medium">{formatINR(revision.annualAmount)}</div>
            </div>
            <span className="text-muted-foreground">=</span>
            <div>
              <div className="text-[11px] font-medium uppercase text-muted-foreground">Total</div>
              <div className="mt-1 text-base font-medium">{formatINR(revision.annualAmount)}</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="ml-auto text-sm text-[#8b5cf6] hover:underline"
            >
              {open ? "Hide Salary Breakdown" : "View Salary Breakdown"}
            </button>
          </div>

          {open && (
            <div className="overflow-x-auto border-t border-border px-4 py-4 sm:px-6">
              <table className="w-full min-w-[360px] text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase text-muted-foreground">
                    <th className="pb-2 font-medium">Component</th>
                    <th className="pb-2 text-right font-medium">Monthly</th>
                    <th className="pb-2 text-right font-medium">Annual</th>
                  </tr>
                </thead>
                <tbody>
                  {revision.components.map((c) => (
                    <tr key={c.name} className="border-t border-border">
                      <td className="py-2">{c.name}</td>
                      <td className="py-2 text-right">{formatINR(Math.round(c.annualAmount / 12))}</td>
                      <td className="py-2 text-right">{formatINR(c.annualAmount)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-border font-semibold">
                    <td className="py-2">Total</td>
                    <td className="py-2 text-right">{formatINR(Math.round(revision.annualAmount / 12))}</td>
                    <td className="py-2 text-right">{formatINR(revision.annualAmount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export default function MySalaryPage() {
  const { data, isLoading, error, refetch } = useMySalary();

  if (isLoading) return <FinanceLoading label="Loading salary" />;
  if (error || !data) {
    return <FinanceError message={errorMessage(error, "Could not load your salary.")} onRetry={() => void refetch()} />;
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="rounded-md border border-border bg-card px-6 py-5">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Current compensation</div>
          <div className="mt-2 text-base font-medium">
            {data.currentAnnualCompensation === null ? "Not set" : `${formatINR(data.currentAnnualCompensation)} / Annum`}
          </div>
        </section>
        <section className="flex flex-wrap items-center gap-x-12 gap-y-3 rounded-md border border-border bg-card px-6 py-5">
          <h2 className="text-2xl font-medium">Payroll</h2>
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pay cycle</div>
            <div className="mt-2 text-base font-medium">{PAY_CYCLE_LABEL[data.payCycle]}</div>
          </div>
        </section>
      </div>

      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="text-2xl font-medium">Salary Timeline</h2>
        <p className="mt-6 rounded-md border border-orange-500 px-4 py-3.5 text-sm text-orange-500">
          Your Income and tax liability is being computed as per {data.taxRegime === "NEW" ? "New" : "Old"} Tax Regime.
        </p>
        {data.revisions.length === 0 ? (
          <FinanceEmpty title="No salary revisions yet" detail="Your salary details will appear here once HR adds them." />
        ) : (
          <ol className="mt-6 space-y-0">
            {data.revisions.map((r, i) => (
              <Revision key={r.id} revision={r} isLast={i === data.revisions.length - 1} />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
