"use client";

import { useEffect, useState } from "react";

export function DigitalClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <div className="inline-flex whitespace-nowrap items-baseline gap-2 rounded-md border border-primary/20 bg-background px-3 py-3 text-xl font-medium tabular-nums sm:px-5 sm:text-xl">
        {now
          ? new Intl.DateTimeFormat(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            }).format(now)
          : "--:--:--"}
      </div>
      <p className="mt-3 text-sm font-medium">
        {now
          ? new Intl.DateTimeFormat(undefined, {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            }).format(now)
          : " "}
      </p>
    </>
  );
}
