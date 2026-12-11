"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMyPayslipYears, useMyPayslips, type Payslip } from "@/hooks/finances/useFinances";
import { FinanceEmpty, FinanceError, FinanceLoading, errorMessage } from "@/components/finances/FinanceStates";
import { amountInWords, formatAmount, formatDate, monthName, payslipToHtml } from "@/lib/finances";

function Cell({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[9px] font-medium uppercase text-muted-foreground">{label}</div>
      <div className="mt-0.5 wrap-break-word text-[10px] font-semibold">{value || "—"}</div>
    </div>
  );
}

function Lines({ title, lines, total, totalLabel }: { title: string; lines: Payslip["earnings"]; total: number; totalLabel: string }) {
  return (
    <div>
      <h4 className="mb-2 text-[9px] font-semibold uppercase text-muted-foreground">{title}</h4>
      <ul className="space-y-2 text-[10px]">
        {lines.map((l) => (
          <li key={l.name} className="flex justify-between gap-4">
            <span className="font-medium">{l.name}</span>
            <span>{formatAmount(l.amount)}</span>
          </li>
        ))}
        <li className="flex justify-between gap-4 pt-1 font-semibold">
          <span>{totalLabel}</span>
          <span>{formatAmount(total)}</span>
        </li>
      </ul>
    </div>
  );
}

function PayslipDocument({ slip }: { slip: Payslip }) {
  const { details } = slip;
  return (
    <article aria-label={`Payslip ${monthName(slip.month)} ${slip.year}`} className="mx-auto w-full max-w-100 rounded-sm bg-card p-5 text-foreground shadow-sm ring-1 ring-border">
      <header className="border-b border-border pb-4">
        <h3 className="text-sm">
          <span className="font-bold">PAYSLIP</span> <span className="uppercase">{monthName(slip.month)} {slip.year}</span>
        </h3>
        {details.companyName && <p className="mt-2 text-[9px] font-semibold uppercase">{details.companyName}</p>}
      </header>

      <section className="border-b border-border py-4">
        <h4 className="mb-3 text-[10px] font-bold uppercase">{details.employeeName}</h4>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4">
          <Cell label="Employee number" value={details.employeeCode} />
          <Cell label="Date joined" value={formatDate(details.dateJoined)} />
          <Cell label="Department" value={details.department} />
          <Cell label="Designation" value={details.designation} />
          <Cell label="Bank" value={details.bankName} />
          <Cell label="Bank IFSC" value={details.ifsc} />
          <Cell label="Bank account" value={details.bankAccountMasked} />
          <Cell label="UAN" value={details.uan} />
          <Cell label="PF number" value={details.pfNumber} />
          <Cell label="ESI number" value={details.esiNumber} />
          <Cell label="PAN number" value={details.panMasked} />
        </div>
      </section>

      <section className="border-b border-border py-4">
        <h4 className="mb-3 text-[10px] font-bold uppercase">Salary details</h4>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Cell label="Actual payable days" value={slip.payableDays} />
          <Cell label="Total working days" value={slip.totalWorkingDays} />
          <Cell label="Loss of pay days" value={slip.lossOfPayDays} />
          <Cell label="Days payable" value={slip.payableDays} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 py-4 sm:grid-cols-2 sm:divide-x sm:divide-border">
        <Lines title="Earnings" lines={slip.earnings} total={slip.totalEarnings} totalLabel="Total Earnings (A)" />
        <div className="sm:pl-5">
          <Lines title="Contributions" lines={slip.contributions} total={slip.totalContributions} totalLabel="Total Contributions (B)" />
        </div>
      </section>

      <section className="rounded-sm bg-muted px-3 py-3 text-[10px]">
        <div className="flex justify-between gap-4 font-semibold">
          <span>Net Salary Payable ( A - B )</span>
          <span>{formatAmount(slip.netPay)}</span>
        </div>
        <div className="mt-2 flex justify-between gap-4 font-semibold">
          <span className="shrink-0">Net Salary in words</span>
          <span className="text-right">{amountInWords(slip.netPay)}</span>
        </div>
      </section>

      <footer className="mt-4 space-y-1 text-[9px] italic text-muted-foreground">
        <p>**Note : All amounts displayed in this payslip are in <strong>INR</strong></p>
        <p>* This is computer generated statement, does not require signature.</p>
      </footer>
    </article>
  );
}

function downloadPayslip(slip: Payslip) {
  const url = URL.createObjectURL(new Blob([payslipToHtml(slip)], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `Payslip-${monthName(slip.month)}-${slip.year}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PayslipsPage() {
  const years = useMyPayslipYears();
  const [pickedYear, setPickedYear] = useState<number | null>(null);
  const [pickedMonth, setPickedMonth] = useState<number | null>(null);

  // Until the user chooses, show the newest year that has payslips
  const year = pickedYear ?? years.data?.[0];
  const payslips = useMyPayslips(year);
  const slips = useMemo(() => payslips.data ?? [], [payslips.data]);
  const selected = slips.find((p) => p.month === pickedMonth) ?? slips[0];

  if (years.isLoading) return <FinanceLoading label="Loading payslips" />;
  if (years.error) {
    return <FinanceError message={errorMessage(years.error, "Could not load your payslips.")} onRetry={() => void years.refetch()} />;
  }
  if (!years.data?.length) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <FinanceEmpty title="No payslips yet" detail="Your payslips will appear here once payroll has been processed." />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="flex items-center gap-2 text-sm font-medium">
          Payslips
          <button
            type="button"
            onClick={() => selected && downloadPayslip(selected)}
            disabled={!selected}
            className="inline-flex items-center gap-1 text-xs font-normal text-[#8b5cf6] hover:underline disabled:opacity-50"
          >
            <Download className="size-3" /> Download payslips
          </button>
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">Here you can manage all generated payslips for applicable years.</p>
      </div>

      <label className="block w-full max-w-55">
        <span className="sr-only">Year</span>
        <select
          value={year}
          onChange={(e) => {
            setPickedYear(Number(e.target.value));
            setPickedMonth(null);
          }}
          className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs outline-none focus:border-ring"
        >
          {years.data.map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </select>
      </label>

      {payslips.isLoading ? (
        <FinanceLoading label="Loading payslips" />
      ) : payslips.error ? (
        <FinanceError message={errorMessage(payslips.error, "Could not load payslips for this year.")} onRetry={() => void payslips.refetch()} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-md border border-border bg-card">
            <h2 className="border-b border-border px-3 py-2 text-[10px] font-semibold uppercase text-muted-foreground">Payslips</h2>
            <ul>
              {slips.map((p) => {
                const active = p.id === selected?.id;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setPickedMonth(p.month)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "w-full border-b border-border px-3 py-2.5 text-left text-xs transition-colors last:border-b-0",
                        active ? "bg-[#8b5cf6]/15 font-semibold text-foreground" : "text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {monthName(p.month)} {p.year}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {selected ? (
            <section className="rounded-md border border-border bg-muted/40">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-xs font-medium">
                  {monthName(selected.month)} {selected.year}
                </h2>
                <button
                  type="button"
                  onClick={() => downloadPayslip(selected)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#8b5cf6] px-3 py-1.5 text-xs text-foreground hover:bg-[#8b5cf6]/10"
                >
                  <Download className="size-3.5" /> Download Payslip
                </button>
              </div>
              <div className="p-4 sm:p-8">
                <PayslipDocument slip={selected} />
              </div>
            </section>
          ) : (
            <FinanceEmpty title="No payslips for this year" detail="Pick another year to see earlier payslips." />
          )}
        </div>
      )}
    </div>
  );
}
