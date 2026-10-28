import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BalanceDetails } from "@/lib/leave";

function ModalShell({
  title,
  onClose,
  maxWidth,
  scroll,
  children,
}: {
  titleId?: string;
  title: string;
  onClose: () => void;
  maxWidth: string;
  scroll?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className={`w-full sm:${maxWidth} gap-0 bg-card p-6 ${scroll ? "max-h-[85vh] overflow-y-auto" : ""}`}
      >
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="text-base font-semibold text-foreground">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, valueClass = "font-semibold text-foreground", last }: { label: string; value: string; valueClass?: string; last?: boolean }) {
  return (
    <div className={`flex justify-between py-2 ${last ? "" : "border-b border-border"}`}>
      <span className="text-muted-foreground">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}

export function BalanceDetailsDialog({ details, onClose }: { details: BalanceDetails; onClose: () => void }) {
  return (
    <ModalShell titleId="leave-breakdown-title" title={`${details.name} Breakdown`} onClose={onClose} maxWidth="max-w-md">
      <div className="mt-4 space-y-3 text-xs">
        <Row label="Available Balance:" value={details.available} valueClass="font-semibold text-success" />
        <Row label="Consumed / Used:" value={details.consumed} />
        {details.accruedSoFar && <Row label="Accrued So Far:" value={details.accruedSoFar} />}
        <Row label="Annual Quota:" value={details.annualQuota} last={!details.accrualPolicy} />
        {details.accrualPolicy && <Row label="Accrual Policy:" value={details.accrualPolicy} valueClass="font-medium text-foreground/80" last />}
      </div>
      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onClose} className="rounded-md bg-muted px-4 py-2 text-xs font-medium text-foreground hover:bg-muted">
          Close
        </button>
      </div>
    </ModalShell>
  );
}

const POLICY_SECTIONS = [
  ["1. Accrual Calculation", "Leaves with monthly accrual are credited proportionally at the start of each month (1/12th of total annual quota). Upfront leaves are available from January 1st."],
  ["2. Carry Forward", "Unused Earned Leave can be carried forward up to maximum permissible limit at year-end. Casual and Sick leaves lapse automatically at the end of the calendar year."],
  ["3. Half-Day Requests", "Half-day leave counts as 0.5 working day and keeps your attendance session open for clocking in during the remaining half day."],
  ["4. Notice & Backdated Limits", "Planned leaves require advance notice per company guidelines. Backdated requests must be submitted within policy deadlines."],
] as const;

export function LeavePolicyDialog({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell titleId="policy-explanation-title" title="Leave Policy Explanation" onClose={onClose} maxWidth="max-w-lg" scroll>
      <div className="mt-4 space-y-4 text-xs leading-relaxed text-foreground/80">
        {POLICY_SECTIONS.map(([heading, text]) => (
          <div key={heading}>
            <h4 className="font-semibold text-foreground">{heading}</h4>
            <p className="mt-1 text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onClose} className="rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
          Understood
        </button>
      </div>
    </ModalShell>
  );
}

export function CompOffDialog({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell titleId="compoff-title" title="Request Compensatory Off Credit" onClose={onClose} maxWidth="max-w-md">
      <div className="mt-4 space-y-3 text-xs">
        <p className="text-foreground/80">
          You can claim comp-off credit for working on non-working days (weekends or public holidays) with prior approval.
        </p>
        <div>
          <label htmlFor="worked-date-input" className="block font-medium text-foreground/80">Date Worked</label>
          <input
            id="worked-date-input"
            type="date"
            className="mt-1.5 w-full rounded-md border border-border bg-muted px-3 py-2 text-xs text-foreground outline-none focus:border-ring"
          />
        </div>
        <div>
          <label htmlFor="justification-textarea" className="block font-medium text-foreground/80">Justification / Project Task</label>
          <textarea
            id="justification-textarea"
            rows={3}
            placeholder="Describe the overtime work performed..."
            className="mt-1.5 w-full rounded-md border border-border bg-muted p-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-ring"
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} className="rounded-md border border-border px-4 py-2 text-xs font-medium text-foreground/80 hover:bg-muted">
          Cancel
        </button>
        <button type="button" onClick={onClose} className="rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
          Submit Claim
        </button>
      </div>
    </ModalShell>
  );
}
