"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/hooks/auth/useMe";
import {
  HOME,
  ME_PERFORMANCE_TAB,
  ME_TABS,
  MY_SPACE,
  isActivePath,
  isVisible,
  modeForPath,
  visibleAdminSections,
  type NavItem,
} from "@/components/layout/nav-config";

function NavLink({ item, pathname, onClose }: { item: NavItem; pathname: string; onClose: () => void }) {
  const { href, label, icon: Icon, placeholder, badge } = item;
  const active = !placeholder && (label === "Me" ? pathname.startsWith("/me") : isActivePath(pathname, href));
  const className = cn(
    "group app-sidebar-link relative flex min-h-0 flex-1 items-center gap-3 px-5 text-sm transition-colors md:max-h-24 md:flex-col md:justify-center md:gap-1 md:px-1 md:text-[10px]",
    active ? "app-theme-active text-white" : "app-theme-hover"
  );
  const contents = (
    <>
      <div className="relative">
        <Icon className="size-5 shrink-0 stroke-[1.7] md:size-[21px]" />
        {badge !== undefined && (
          <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold leading-none text-white shadow">
            {badge}
          </span>
        )}
      </div>
      <span className="md:max-w-[104px] md:text-center md:leading-tight">{label}</span>
    </>
  );

  if (placeholder) {
    return (
      <div aria-disabled="true" title={`${label} coming soon`} className={cn(className, "cursor-default opacity-75")}>
        {contents}
      </div>
    );
  }
  return (
    <Link href={href} aria-current={active ? "page" : undefined} onClick={onClose} className={className}>
      {contents}
    </Link>
  );
}

function MeItem({ item, pathname, onClose }: { item: NavItem; pathname: string; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setOpen(true);
  };
  const hideSoon = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 200);
  };
  const handleNavigate = () => {
    setOpen(false);
    onClose();
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col md:max-h-24" onMouseEnter={show} onMouseLeave={hideSoon}>
      <NavLink item={item} pathname={pathname} onClose={handleNavigate} />
      {open && (
        <div
          role="menu"
          aria-label="Me submenu"
          className="absolute left-full top-0 z-50 ml-1.5 hidden w-48 rounded-lg border border-border bg-popover py-2 text-popover-foreground shadow-2xl md:block"
          onMouseEnter={show}
          onMouseLeave={hideSoon}
        >
          {[...ME_TABS, ME_PERFORMANCE_TAB].map((tab) => {
            const active = "match" in tab && pathname.startsWith(tab.match);
            return (
              <Link
                key={tab.label}
                href={tab.href}
                role="menuitem"
                onClick={handleNavigate}
                className={cn(
                  "flex items-center justify-between px-4 py-2.5 text-xs font-medium transition-colors hover:bg-muted",
                  active ? "bg-muted font-semibold" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                {tab.label !== "Attendance" && tab.label !== "Leave" && <ChevronRight className="size-3.5 opacity-60" />}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AppSidebar({
  role,
  open,
  onClose,
}: {
  role?: Role;
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const isAdmin = !!role && ADMIN_ROLES.includes(role);
  const adminMode = isAdmin && modeForPath(pathname) === "admin";
  const items = adminMode
    ? [HOME, ...visibleAdminSections(role).flatMap((s) => s.items)]
    : MY_SPACE.filter((item) => isVisible(item, role));

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-black/55 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          "app-sidebar fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col transition-transform duration-200 md:sticky md:top-0 md:h-dvh md:w-[104px] md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Link
          href="/dashboard"
          onClick={onClose}
          className="app-theme-header-deep flex h-[60px] shrink-0 items-center justify-center gap-2 px-3 text-white md:flex-col md:gap-0"
        >
          <Image src="/logo-icon.png" alt="" width={30} height={30} className="size-[30px] object-contain" />
          <span className="font-semibold tracking-tight md:hidden">PeopleSync</span>
          <span className="hidden text-[9px] font-semibold tracking-wide md:block">PeopleSync</span>
        </Link>

        <nav aria-label="Main navigation" className="flex min-h-0 flex-1 flex-col overflow-visible">
          {items.map((item) =>
            item.label === "Me" ? (
              <MeItem key={item.href} item={item} pathname={pathname} onClose={onClose} />
            ) : (
              <NavLink key={item.href} item={item} pathname={pathname} onClose={onClose} />
            )
          )}
        </nav>
      </aside>
    </>
  );
}
