"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Animate route content without remounting pages or their data hooks.
export default function RouteMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.classList.remove("route-motion");
    void container.offsetWidth;
    container.classList.add("route-motion");

    const timeout = window.setTimeout(() => container.classList.remove("route-motion"), 520);
    return () => window.clearTimeout(timeout);
  }, [pathname]);

  return <div ref={containerRef} className="min-w-0">{children}</div>;
}