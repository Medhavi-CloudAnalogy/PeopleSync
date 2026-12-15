"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/hooks/auth/useMe";
import {
  HOME,
  ME_PERFORMANCE_TAB,
  ME_TABS,
  MY_SPACE,
  ROLE_NAV,
  isActivePath,
  isVisible,
  visibleAdminSections,
  type NavMode,
  type NavItem,
} from "@/components/layout/nav-config";

function NavLink({ item, pathname, onClose }: { item: NavItem; pathname: string; onClose: () => void }) {
  const { href, label, icon: Icon, placeholder, badge } = item;
  const active = !placeholder && (label === "Me" ? pathname.startsWith("/me") || pathname.startsWith("/myprofile") : isActivePath(pathname, href));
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

function OrgMenuLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const active = !item.placeholder && isActivePath(pathname, item.href);
  const className = cn(
    "flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium transition-colors",
    active ? "bg-muted font-semibold text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
    item.placeholder && "cursor-default opacity-60",
  );

  if (item.placeholder) {
    return <div role="menuitem" aria-disabled="true" title={`${item.label} coming soon`} className={className}><Icon className="size-4 shrink-0" /><span>{item.label}</span></div>;
  }

  return (
    <Link href={item.href} role="menuitem" aria-current={active ? "page" : undefined} onClick={onNavigate} className={className}>
      <Icon className="size-4 shrink-0" />
      <span>{item.label}</span>
    </Link>
  );
}

function OrgItem({ item, pathname, onClose }: { item: NavItem; pathname: string; onClose: () => void }) {
  const active = isActivePath(pathname, item.href) || item.children?.some((child) =>
    child.children?.some((leaf) => isActivePath(pathname, leaf.href)) || isActivePath(pathname, child.href),
  ) === true;
  const [open, setOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinnedRef = useRef(false);

  const show = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setOpen(true);
  };
  const showOnDesktopHover = () => {
    if (window.matchMedia("(min-width: 768px)").matches) show();
  };
  const hideSoon = () => {
    if (!window.matchMedia("(min-width: 768px)").matches) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      if (pinnedRef.current) return;
      setOpen(false);
      setOpenGroup(null);
    }, 200);
  };
  const toggle = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    const next = !pinnedRef.current;
    pinnedRef.current = next;
    setOpen(next);
    if (!next) setOpenGroup(null);
  };
  const navigate = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    pinnedRef.current = false;
    setOpen(false);
    setOpenGroup(null);
    onClose();
  };
  const toggleGroup = (label: string, mobile: boolean) => {
    setOpen(true);
    setOpenGroup((current) => mobile && current === label ? null : label);
  };

  const renderEntry = (child: NavItem, mobile = false) => {
    const Icon = child.icon;
    if (!child.children?.length) {
      return <OrgMenuLink key={child.label} item={child} pathname={pathname} onNavigate={navigate} />;
    }

    return (
      <div
        key={child.label}
        className="relative"
        onMouseEnter={() => {
          if (window.matchMedia("(min-width: 768px)").matches) setOpenGroup(child.label);
        }}
        onMouseLeave={hideSoon}
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={openGroup === child.label}
          onClick={() => toggleGroup(child.label, mobile)}
          className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Icon className="size-4 shrink-0" />
          <span className="flex-1">{child.label}</span>
          {mobile
            ? <ChevronDown className={cn("size-3.5 transition-transform", openGroup === child.label && "rotate-180")} />
            : <ChevronRight className="size-3.5 opacity-60" />}
        </button>
        {openGroup === child.label && (
          <div
            role="menu"
            aria-label={child.label}
            className={mobile
              ? "ml-4 border-l border-border pl-1"
              : "absolute left-full top-0 z-50 ml-1.5 w-52 rounded-lg border border-border bg-popover py-2 text-popover-foreground shadow-2xl"}
            onMouseEnter={showOnDesktopHover}
            onMouseLeave={hideSoon}
          >
            {child.children.map((leaf) => (
              <OrgMenuLink key={leaf.label} item={leaf} pathname={pathname} onNavigate={navigate} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const Icon = item.icon;
  return (
    <div className="relative flex min-h-0 flex-none flex-col md:max-h-24 md:flex-1" onMouseEnter={showOnDesktopHover} onMouseLeave={hideSoon}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className={cn(
          "group app-sidebar-link relative flex min-h-12 w-full items-center gap-3 px-5 text-sm transition-colors md:min-h-0 md:max-h-24 md:flex-1 md:flex-col md:justify-center md:gap-1 md:px-1 md:text-[10px]",
          active ? "app-theme-active text-white" : "app-theme-hover",
        )}
      >
        <Icon className="size-5 shrink-0 stroke-[1.7] md:size-[21px]" />
        <span className="md:max-w-[104px] md:text-center md:leading-tight">{item.label}</span>
        <ChevronRight className={cn("ml-auto size-4 md:hidden", open && "rotate-90")} />
      </button>
      {open && (
        <>
          <div
            role="menu"
            aria-label="Org submenu"
            className="absolute left-full top-0 z-50 ml-1.5 hidden w-52 rounded-lg border border-border bg-popover py-2 text-popover-foreground shadow-2xl md:block"
            onMouseEnter={showOnDesktopHover}
            onMouseLeave={hideSoon}
          >
            {item.children?.map((child) => renderEntry(child))}
          </div>
          <div role="menu" aria-label="Org submenu" className="space-y-1 bg-sidebar px-2 py-2 md:hidden">
            {item.children?.map((child) => renderEntry(child, true))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AppSidebar({
  role,
  mode,
  open,
  onClose,
  onSelectMySpace,
}: {
  role?: Role;
  mode: NavMode;
  open: boolean;
  onClose: () => void;
  onSelectMySpace: () => void;
}) {
  const pathname = usePathname();
  const isAdmin = !!role && ADMIN_ROLES.includes(role);
  const items = isAdmin && mode === "admin"
    ? [HOME, ...visibleAdminSections(role).flatMap((s) => s.items)]
    : mode === "role"
      ? [
          ...MY_SPACE.slice(0, 3).filter((item) => isVisible(item, role)),
          ...ROLE_NAV.filter((item) => isVisible(item, role)),
          ...MY_SPACE.slice(3).filter((item) => isVisible(item, role)),
        ]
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
          onClick={() => {
            onSelectMySpace();
            onClose();
          }}
          className="app-theme-header-deep flex h-[60px] min-h-[60px] shrink-0 items-center justify-center gap-2 px-3 text-white md:flex-col md:gap-0"
        >
          <Image src="/logo-icon.png" alt="" width={30} height={30} className="size-[30px] object-contain" />
          <span className="font-semibold tracking-tight md:hidden">PeopleSync</span>
          <span className="hidden text-[9px] font-semibold tracking-wide md:block">PeopleSync</span>
        </Link>

        <nav aria-label="Main navigation" className="flex min-h-0 flex-1 flex-col overflow-y-auto md:overflow-visible">
          {items.map((item) =>
            item.label === "Me" ? (
              <MeItem key={item.href} item={item} pathname={pathname} onClose={onClose} />
            ) : item.label === "Org" ? (
              <OrgItem key={item.href} item={item} pathname={pathname} onClose={onClose} />
            ) : item.label === "Home" ? (
              <NavLink
                key={item.href}
                item={item}
                pathname={pathname}
                onClose={() => {
                  onSelectMySpace();
                  onClose();
                }}
              />
            ) : (
              <NavLink key={item.href} item={item} pathname={pathname} onClose={onClose} />
            )
          )}
        </nav>
      </aside>
    </>
  );
}
