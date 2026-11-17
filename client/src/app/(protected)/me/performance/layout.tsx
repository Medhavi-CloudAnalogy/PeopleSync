"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useMe, type Role } from "@/hooks/auth/useMe";

const TABS: { label: string; href: string; roles?: Role[] }[] = [
  { label: "Objectives", href: "/me/performance/objectives" },
  { label: "Feedback", href: "/me/performance/feedback" },
];

export default function PerformanceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: me } = useMe();
  const tabs = TABS.filter((tab) => !tab.roles || (!!me && tab.roles.includes(me.role)));

  return (
    <div className="flex min-h-[calc(100vh-108px)] flex-col">
      <nav aria-label="Performance sections" className="sticky top-[108px] z-[9] border-b border-border bg-background">
        <div className="flex h-10 items-center gap-6 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {tabs.map((tab) => {
            const active = pathname === tab.href || (tab.href !== "/me/performance" && pathname.startsWith(`${tab.href}/`));
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-10 shrink-0 items-center text-xs font-medium transition-colors sm:text-sm",
                  active ? "border-b-2 border-primary text-foreground" : "text-muted-foreground hover:text-foreground"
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
