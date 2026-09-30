"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Building2, LayoutDashboard, LogOut, MapPin, Menu, ScrollText, Users , Users2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthProvider";
import { useMe, type Role } from "@/hooks/useMe";
import { cn } from "@/lib/utils";
import { ADMIN_ROLES, HR_ROLES } from "@/lib/roles";

type NavItem = { href: string; label: string; icon: LucideIcon; roles?: Role[] };

// Add new pages here. Set `roles` to hide a link from everyone else.
const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/departments", label: "Departments", icon: Building2, roles: HR_ROLES },
  { href: "/designations", label: "Designations", icon: BadgeCheck, roles: HR_ROLES },
  { href: "/locations", label: "Locations", icon: MapPin, roles: HR_ROLES },
  { href: "/teams", label: "Teams", icon: Users, roles: HR_ROLES },
  { href: "/employees", label: "Employees", icon: Users2, roles: HR_ROLES },  
  { href: "/audit-log", label: "Audit log", icon: ScrollText, roles: ADMIN_ROLES },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);

  const items = NAV.filter((item) => !item.roles || (me && item.roles.includes(me.role)));

  async function handleLogout() {
    await logout();
    queryClient.clear(); // drop cached data so the next user on this browser starts clean
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen">
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-background transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="px-6 py-5 text-lg font-semibold">PeopleSync</div>

        <nav className="flex-1 space-y-1 px-3">
          {items.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t p-4">
          <p className="truncate text-xs text-muted-foreground">{me?.email}</p>
          <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b px-4 py-3 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <span className="font-semibold">PeopleSync</span>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}