interface BalanceDonutProps {
  value: string;
  available: string;
  consumed: string;
  label?: string;
  ringColor?: string;
  trackColor?: string;
  isEmpty?: boolean;
  ratio?: number;
}

// Circular progress gauge for balance cards
export function BalanceDonut({
  value,
  available,
  consumed,
  label = "Available",
  ringColor = "var(--chart-1)",
  trackColor = "rgba(128,128,128,0.22)",
  isEmpty = false,
  ratio = 0,
}: BalanceDonutProps) {
  const size = 130;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const availableRatio = Math.min(1, Math.max(0, ratio));

  if (isEmpty) {
    return (
      <div className="flex h-[140px] items-center justify-center">
        <span className="text-xs text-muted-foreground">No data to display.</span>
      </div>
    );
  }

  return (
    <div className="relative flex h-[140px] items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Available: ${available}; Consumed: ${consumed}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference * (1 - availableRatio)} ${circumference}`}
          strokeDashoffset={-circumference * availableRatio}
          strokeLinecap="butt"
        >
          <title>Consumed: {consumed}</title>
        </circle>
        {availableRatio > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference * availableRatio} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="butt"
          >
            <title>Available: {available}</title>
          </circle>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-bold leading-tight text-foreground sm:text-base">{value}</span>
        <span className="mt-0.5 text-[11px] text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
