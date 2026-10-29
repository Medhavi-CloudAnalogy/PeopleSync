"use client";

import { useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { MONTHS, WEEK_DAYS } from "@/lib/leave";

export interface ConsumedType {
  name: string;
  used: number;
  color: string;
}

const CIRCUMFERENCE = 2 * Math.PI * 41;

function StatCard({ title, info, children }: { title: string; info: string; children: ReactNode }) {
  const [showInfo, setShowInfo] = useState(false);
  return (
    <div className="flex h-[195px] flex-col justify-between rounded-md border border-border bg-background p-4 shadow sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-normal text-foreground">{title}</span>
        <button
          type="button"
          aria-label={`${title} info`}
          aria-expanded={showInfo}
          onClick={() => setShowInfo((v) => !v)}
          className="text-muted-foreground/70 transition-colors hover:text-foreground/80"
        >
          <Info className="size-4" />
        </button>
      </div>
      {showInfo && <p className="rounded bg-muted p-2 text-[11px] text-foreground/80">{info}</p>}
      {children}
    </div>
  );
}

function BarChart({
  labels,
  values,
  maxBar,
  barWidth,
  labelClass,
  padding,
  unit,
}: {
  labels: readonly string[];
  values: number[];
  maxBar: number;
  barWidth: number;
  labelClass: string;
  padding: string;
  unit: string;
}) {
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <div className="relative mt-auto flex flex-col justify-end">
      <div className="absolute inset-x-0 top-3 border-t border-border" />
      <div className={`flex h-[82px] items-end justify-between ${padding}`}>
        {labels.map((label, i) => {
          const height = total > 0 && values[i] > 0 ? Math.max(6, Math.round((values[i] / max) * maxBar)) : 2;
          return (
            <div key={label} className="flex flex-1 flex-col items-center">
              <div
                className="rounded-none bg-primary transition-all"
                style={{ height, width: barWidth }}
                title={`${label}: ${values[i]} ${unit}`}
              />
            </div>
          );
        })}
      </div>
      <div className={`mt-2.5 flex justify-between ${padding} ${labelClass} text-foreground/80`}>
        {labels.map((label) => (
          <span key={label} className="flex-1 text-center font-normal">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function ConsumedDonut({ types, total }: { types: ConsumedType[]; total: number }) {
  let offsetAngle = 0;
  return (
    <div className="relative my-auto flex items-center justify-center">
      <svg width={122} height={122} viewBox="0 0 122 122" className="-rotate-90">
        <circle cx={61} cy={61} r={41} fill="none" stroke="var(--muted)" strokeWidth={17} />
        {total > 0 &&
          types.map((t) => {
            const fraction = t.used / total;
            const angle = offsetAngle;
            offsetAngle += fraction * 360;
            return (
              <circle
                key={t.name}
                cx={61}
                cy={61}
                r={41}
                fill="none"
                stroke={t.color}
                strokeWidth={17}
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE - fraction * CIRCUMFERENCE}
                className="transition-opacity hover:opacity-75"
                style={{ transformOrigin: "center", transform: `rotate(${angle}deg)` }}
              >
                <title>{`${t.name}: ${t.used} ${t.used === 1 ? "day" : "days"} consumed`}</title>
              </circle>
            );
          })}
      </svg>
      <div className={`absolute inset-0 flex flex-col items-center justify-center text-center text-[12px] font-normal leading-tight ${total === 0 ? "text-muted-foreground" : "text-foreground"}`}>
        <span>Leave</span>
        <span>Types</span>
      </div>
    </div>
  );
}

export function LeaveStatsSection({
  weekly,
  monthly,
  consumedTypes,
  totalConsumed,
}: {
  weekly: number[];
  monthly: number[];
  consumedTypes: ConsumedType[];
  totalConsumed: number;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-foreground sm:text-lg">My Leave Stats</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard title="Weekly Pattern" info="Shows which days of the week you take leave most frequently.">
          <BarChart labels={WEEK_DAYS} values={weekly} maxBar={68} barWidth={22} labelClass="text-[12px]" padding="px-2" unit="day(s)" />
        </StatCard>
        <StatCard title="Consumed Leave Types" info="Distribution of leave types consumed throughout the year.">
          <ConsumedDonut types={consumedTypes} total={totalConsumed} />
        </StatCard>
        <StatCard title="Monthly Stats" info="Monthly breakdown of days taken on leave.">
          <BarChart labels={MONTHS} values={monthly} maxBar={72} barWidth={16} labelClass="text-[11px]" padding="px-0.5" unit="day(s)" />
        </StatCard>
      </div>
    </section>
  );
}
