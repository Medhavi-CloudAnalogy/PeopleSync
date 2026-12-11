"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Paperclip } from "lucide-react";
import { useMyFinanceSummary, type IdentityDocument } from "@/hooks/finances/useFinances";
import { FinanceError, FinanceLoading, errorMessage } from "@/components/finances/FinanceStates";
import {
  DOCUMENT_LABEL,
  GENDER_LABEL,
  PAYMENT_MODE_LABEL,
  SLOT_HEADING,
  formatCycle,
  formatDate,
} from "@/lib/finances";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-md border border-border bg-card">
      <h2 className="border-b border-border px-4 py-3 text-sm font-medium">{title}</h2>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Field({ label, value, className }: { label: string; value?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 wrap-break-word text-xs font-medium">{value || "—"}</dd>
    </div>
  );
}

function MaskedNumber({ doc }: { doc: IdentityDocument }) {
  const [shown, setShown] = useState(false);
  const label = doc.type === "PAN" ? "PAN" : "Aadhaar number";
  return (
    <span className="inline-flex items-center gap-1.5">
      {shown && doc.fullNumber ? doc.fullNumber : doc.maskedNumber}
      {doc.fullNumber && (
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? `Hide ${label}` : `Show ${label}`}
          className="text-muted-foreground hover:text-foreground"
        >
          {shown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
      )}
    </span>
  );
}

function IdentityBlock({ doc }: { doc: IdentityDocument }) {
  const heading = SLOT_HEADING[doc.slot];
  const isPan = doc.type === "PAN";
  return (
    <div>
      {heading && <h3 className="mb-3 mt-6 text-sm font-semibold">{heading}</h3>}
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span>{DOCUMENT_LABEL[doc.type]}</span>
          {doc.verified && (
            <span className="rounded-sm bg-emerald-500 px-1.5 py-px text-[9px] font-bold uppercase text-white">Verified</span>
          )}
        </div>
        {doc.fileCount > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] text-primary">
            <Paperclip className="size-3" />
            {doc.fileCount} file(s)
          </span>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label={isPan ? "Permanent Account Number (PAN)" : "Aadhaar Number"} value={<MaskedNumber doc={doc} />} />
        {isPan ? (
          <>
            <Field label="Name" value={doc.nameOnDocument} />
            <Field label="Date of Birth" value={formatDate(doc.dateOfBirth)} />
            <Field label="Parent's Name" value={doc.parentName} />
          </>
        ) : (
          <>
            <Field label="Enrollment Number" value={doc.enrollmentNumber ?? "Not Available"} />
            <Field label="Date of Birth" value={formatDate(doc.dateOfBirth)} />
            <Field label="Name" value={doc.nameOnDocument} />
            <Field label="Address" value={doc.address} />
            <Field label="Gender" value={doc.gender ? GENDER_LABEL[doc.gender] : null} />
          </>
        )}
      </dl>
    </div>
  );
}

export default function FinancesSummaryPage() {
  const { data, isLoading, error, refetch } = useMyFinanceSummary();

  if (isLoading) return <FinanceLoading label="Loading finance summary" />;
  if (error || !data) {
    return <FinanceError message={errorMessage(error, "Could not load your finance summary.")} onRetry={() => void refetch()} />;
  }

  const { lastPayrollCycle: cycle, payment, statutory, identityDocuments } = data;
  const { pf, esi, lwf } = statutory;

  return (
    <div className="space-y-4 p-4 sm:p-6 lg:p-8">
      <section className="flex flex-wrap items-center gap-x-12 gap-y-4 rounded-md border border-border bg-card px-4 py-4">
        <h2 className="text-sm font-medium">Payroll summary</h2>
        {cycle ? (
          <dl className="flex flex-wrap gap-x-12 gap-y-3">
            <Field label="Last processed cycle" value={formatCycle(cycle)} />
            <Field label="Working days" value={cycle.workingDays} />
            <Field label="Loss of pay" value={cycle.lossOfPayDays} />
            <Field
              label="Payslip"
              value={
                <Link href="/my-finances/my-pay/payslips" className="text-primary hover:underline">
                  View payslip
                </Link>
              }
            />
          </dl>
        ) : (
          <p className="text-xs text-muted-foreground">No payroll cycle has been processed for you yet.</p>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card title="Payment Information">
            <dl className="space-y-5">
              <Field label="Payment mode" value={PAYMENT_MODE_LABEL[payment.mode]} />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <Field label="Bank name" value={payment.bankName} />
                <Field label="Account number" value={payment.accountNumber} />
                <Field label="IFSC code" value={payment.ifsc} />
                <Field label="Name on the account" value={payment.accountHolder} />
                <Field label="Branch" value={payment.branch ?? "N/A"} />
              </div>
            </dl>
          </Card>

          <Card title="Statutory Information">
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-xs font-semibold">PF Account Information</h3>
                <dl className="space-y-4">
                  <Field label="PF status" value={pf.enabled ? "Enabled" : "Disabled"} />
                  {pf.enabled && (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <Field label="PF number" value={pf.number} />
                      <Field label="Universal account number" value={pf.uan} />
                      <Field label="PF join date" value={formatDate(pf.joinedAt)} />
                      <Field label="Name of the account" value={pf.accountName} />
                    </div>
                  )}
                </dl>
              </div>
              <div>
                <h3 className="mb-3 text-xs font-semibold">ESI Account Information</h3>
                <dl className="space-y-4">
                  <Field label="ESI status" value={esi.eligible ? "Eligible" : "Not eligible"} />
                  {esi.eligible && <Field label="ESI number" value={esi.number} />}
                </dl>
              </div>
              <div>
                <h3 className="mb-3 text-xs font-semibold">LWF Details</h3>
                <dl>
                  <Field label="LWF status" value={lwf.enabled ? "Enabled" : "Disabled"} />
                </dl>
              </div>
            </div>
          </Card>
        </div>

        <Card title="Identity Information">
          {identityDocuments.length === 0 ? (
            <p className="text-xs text-muted-foreground">No identity documents have been added yet.</p>
          ) : (
            <div className="-mt-1">
              {identityDocuments.map((doc) => (
                <IdentityBlock key={doc.id} doc={doc} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
