"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "SUMMARY", href: "/my-finances/summary", match: "/my-finances/summary" },
  { label: "MY PAY", href: "/my-finances/my-pay/salary", match: "/my-finances/my-pay" },
];

export default function MyFinancesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-[calc(100vh-60px)] flex-col bg-background text-foreground">
      <div className="sticky top-[60px] z-10 border-b border-border bg-card">
        <div className="flex h-12 items-center px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-6 sm:space-x-8" aria-label="My Finances tabs">
            {TABS.map((tab) => {
              const active = pathname.startsWith(tab.match);
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-12 items-center text-xs font-bold uppercase tracking-wider transition-colors sm:text-sm",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <>
                      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#8b5cf6]" />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-1/2 size-0 -translate-x-1/2 translate-y-[1px] border-x-[5px] border-b-[5px] border-x-transparent border-b-[#8b5cf6]"
                      />
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
