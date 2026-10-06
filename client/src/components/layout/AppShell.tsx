"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Building2, LayoutDashboard, LogOut, MapPin, Menu, ScrollText, Users, Users2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useAuth } from "@/providers/AuthProvider";
import { useMe, type Role } from "@/hooks/useMe";
import { cn } from "@/lib/utils";
import { ADMIN_ROLES, HR_ROLES } from "@/lib/roles";

type NavGroup = "Workspace" | "Organization" | "Administration";
type NavItem = { href: string; label: string; icon: LucideIcon; group: NavGroup; roles?: Role[] };

// Keep route labels, groups, and role visibility in one place for the app shell.
const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Workspace" },
  { href: "/employees", label: "Employees", icon: Users2, group: "Organization", roles: HR_ROLES },
  { href: "/departments", label: "Departments", icon: Building2, group: "Organization", roles: HR_ROLES },
  { href: "/designations", label: "Designations", icon: BadgeCheck, group: "Organization", roles: HR_ROLES },
  { href: "/locations", label: "Locations", icon: MapPin, group: "Organization", roles: HR_ROLES },
  { href: "/teams", label: "Teams", icon: Users, group: "Organization", roles: HR_ROLES },
  { href: "/audit-log", label: "Audit log", icon: ScrollText, group: "Administration", roles: ADMIN_ROLES },
];

// Make the app shell consistent across routes while preserving the existing auth lifecycle.
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);

  const items = NAV.filter((item) => !item.roles || (me && item.roles.includes(me.role)));
  const activeItem = items.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  const groups = Array.from(new Set(items.map((item) => item.group)));

  async function handleLogout() {
    await logout();
    queryClient.clear(); // drop cached data so the next user on this browser starts clean
    router.replace("/login");
  }

  return (
    <div className="flex min-h-dvh bg-background">
      {open && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-foreground/35 backdrop-blur-[2px] md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl shadow-foreground/5 transition-transform duration-200 md:sticky md:top-0 md:h-dvh md:translate-x-0 md:shadow-none",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <span className="grid size-10 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
            <Users2 className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">PeopleSync</span>
            <span className="block text-xs text-muted-foreground">People operations</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
          {groups.map((group) => (
            <div key={group} className="space-y-1">
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase text-muted-foreground/80">
                {group}
              </p>
              {items.filter((item) => item.group === group).map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "group flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                      active
                        ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", !active && "text-muted-foreground group-hover:text-current")} />
                    {label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-sidebar-border p-4">
          <div className="flex min-w-0 items-center gap-3 px-1">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
              {me?.email?.charAt(0).toUpperCase() ?? "P"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium">{me?.email ?? "PeopleSync account"}</span>
              <span className="block text-[11px] capitalize text-muted-foreground">{me?.role?.toLowerCase() ?? "Workspace"}</span>
            </span>
          </div>
          <Button variant="outline" size="sm" className="w-full justify-start gap-2 border-sidebar-border bg-transparent" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur-xl sm:px-6">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </Button>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">{activeItem?.group ?? "PeopleSync"}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-56 truncate text-xs text-muted-foreground lg:block">{me?.email}</span>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1680px] flex-1">{children}</main>
      </div>
    </div>
  );
}