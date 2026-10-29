import { BalanceDonut } from "./BalanceDonut";
import type { BalanceCard, BalanceDetails } from "@/lib/leave";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="font-semibold text-foreground">{value}</p>
    </div>
  );
}

function BalanceCardView({ card, onViewDetails }: { card: BalanceCard; onViewDetails: (d: BalanceDetails) => void }) {
  const quota = <Stat label="Annual Quota" value={card.annualQuota} />;
  return (
    <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow transition-all hover:border-border">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{card.name}</span>
        <button
          type="button"
          onClick={() =>
            onViewDetails({
              name: card.name,
              available: card.available,
              consumed: card.consumed,
              accruedSoFar: card.accruedSoFar,
              annualQuota: card.annualQuota,
              accrualPolicy: card.accrualPolicy,
            })
          }
          className="text-xs text-primary transition-colors hover:underline"
        >
          View details
        </button>
      </div>
      <div className="my-2">
        <BalanceDonut
          value={card.availableValue}
          available={card.available}
          consumed={card.consumed}
          ringColor={card.ringColor}
          trackColor={card.trackColor}
          isEmpty={card.isEmpty}
          ratio={card.ratio}
        />
      </div>
      <div className="grid grid-cols-2 gap-y-3 border-t border-border pt-3 text-xs">
        <Stat label="Available" value={card.available} />
        <Stat label="Consumed" value={card.consumed} />
        {card.accruedSoFar !== undefined ? (
          <Stat label="Accrued so far" value={card.accruedSoFar} />
        ) : card.showAnnualQuotaOnBottomLeft ? (
          quota
        ) : (
          <div />
        )}
        {!card.showAnnualQuotaOnBottomLeft && quota}
      </div>
    </div>
  );
}

export function LeaveBalancesSection({
  cards,
  loading,
  otherTypes,
  onViewDetails,
}: {
  cards: BalanceCard[];
  loading: boolean;
  otherTypes: string;
  onViewDetails: (d: BalanceDetails) => void;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-foreground sm:text-lg">Leave Balances</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading
          ? [1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-lg border border-border bg-card p-4" />
            ))
          : cards.map((card) => <BalanceCardView key={card.id} card={card} onViewDetails={onViewDetails} />)}
      </div>
      <div className="rounded-lg border border-border bg-card p-4 text-xs shadow">
        <span className="font-medium text-foreground/80">Other Leave Types Available :</span>
        <span className="ml-3 text-muted-foreground">{otherTypes}</span>
      </div>
    </section>
  );
}
