"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "My Salary", href: "/my-finances/my-pay/salary" },
  { label: "Payslips", href: "/my-finances/my-pay/payslips" },
];

export default function MyPayLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-[calc(100vh-108px)] flex-col">
      <nav aria-label="My Pay sections" className="sticky top-[108px] z-[9] border-b border-border bg-background">
        <div className="flex h-11 items-center gap-8 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {TABS.map((tab) => {
            const active = pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 shrink-0 items-center text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "border-b-2 border-[#8b5cf6] text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
