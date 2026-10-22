"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Building2,
  ChevronRight,
  CircleDollarSign,
  Headset,
  Inbox,
  LayoutDashboard,
  MapPin,
  MessageCircleMore,
  TrendingUp,
  ScrollText,
  Users,
  Users2,
  UserRound,
} from "lucide-react";
import { ADMIN_ROLES, HR_ROLES } from "@/lib/roles";
import type { Role } from "@/hooks/auth/useMe";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
  placeholder?: boolean;
  badge?: number;
  hasSubmenu?: boolean;
};

// Submenu only up to Performance tab as requested
const ME_SUBMENU = [
  { label: "Attendance", href: "/me/attendance/logs" },
  { label: "Timesheet", href: "/me/timesheet/all-timesheets?fromTimesheet=false", hasChevron: true },
  { label: "Leave", href: "/me/leave" },
  { label: "Performance", href: "#/me/performance", hasChevron: true },
];

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/me/attendance/logs", label: "Me", icon: UserRound, hasSubmenu: true },
  { href: "#", label: "Inbox", icon: Inbox, placeholder: true, badge: 1 },
  { href: "#", label: "My Team", icon: Users, placeholder: true },
  { href: "#", label: "My Finances", icon: CircleDollarSign, placeholder: true },
  { href: "#", label: "Org", icon: Building2, placeholder: true },
  { href: "#", label: "Engage", icon: MessageCircleMore, placeholder: true },
  { href: "#", label: "Helpdesk", icon: Headset, placeholder: true },
  { href: "#", label: "Performance", icon: TrendingUp, placeholder: true },
  { href: "/employees", label: "Employees", icon: Users2, roles: HR_ROLES },
  { href: "/departments", label: "Departments", icon: Building2, roles: HR_ROLES },
  { href: "/designations", label: "Designations", icon: BadgeCheck, roles: HR_ROLES },
  { href: "/locations", label: "Locations", icon: MapPin, roles: HR_ROLES },
  { href: "/teams", label: "Teams", icon: Users, roles: HR_ROLES },
  { href: "/audit-log", label: "Audit log", icon: ScrollText, roles: ADMIN_ROLES },
];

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
  const [meMenuOpen, setMeMenuOpen] = useState(false);
  const meCloseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMeMouseEnter = () => {
    if (meCloseTimeoutRef.current) {
      clearTimeout(meCloseTimeoutRef.current);
      meCloseTimeoutRef.current = null;
    }
    setMeMenuOpen(true);
  };

  const handleMeMouseLeave = () => {
    meCloseTimeoutRef.current = setTimeout(() => {
      setMeMenuOpen(false);
    }, 200);
  };

  const items = NAV.filter((item) => {
    if (role === "SUPER_ADMIN" && item.placeholder) return false;
    return item.placeholder || !item.roles || (role && item.roles.includes(role));
  });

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
        <nav aria-label="Main navigation" className="relative flex min-h-0 flex-1 flex-col overflow-visible py-1 md:py-0">
          {items.map(({ href, label, icon: Icon, placeholder, badge, hasSubmenu }) => {
            const isMeItem = hasSubmenu && label === "Me";
            const active = isMeItem
              ? pathname.startsWith("/me")
              : pathname === href || pathname.startsWith(`${href}/`);

            const className = cn(
              "group app-sidebar-link relative flex min-h-0 flex-1 items-center gap-3 px-5 text-sm transition-colors md:flex-col md:justify-center md:gap-1 md:px-1 md:text-[10px]",
              active ? "app-theme-active text-white" : "app-theme-hover"
            );

            const contents = (
              <>
                <div className="relative">
                  <Icon className="size-5 shrink-0 stroke-[1.7] md:size-[21px]" />
                  {badge !== undefined && (
                    <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-[#ef4444] text-[10px] font-bold leading-none text-white shadow">
                      {badge}
                    </span>
                  )}
                </div>
                <span className="md:max-w-[104px] md:text-center md:leading-tight">{label}</span>
              </>
            );

            if (isMeItem) {
              return (
                <div
                  key={label}
                  className="relative flex min-h-0 flex-1 flex-col"
                  onMouseEnter={handleMeMouseEnter}
                  onMouseLeave={handleMeMouseLeave}
                >
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      setMeMenuOpen(false);
                      onClose();
                    }}
                    className={className}
                  >
                    {contents}
                  </Link>

                  {/* Flyout Submenu for "Me" - Only up to Performance tab */}
                  {meMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Me submenu"
                      className="absolute left-full top-0 z-50 ml-1.5 w-48 rounded-lg border border-[#1e2f4a] bg-[#0c182b] py-2 text-slate-200 shadow-2xl backdrop-blur-sm"
                      onMouseEnter={handleMeMouseEnter}
                      onMouseLeave={handleMeMouseLeave}
                    >
                      {ME_SUBMENU.map((subItem) => {
                        const isSubActive =
                          (subItem.label === "Timesheet" && pathname.startsWith("/me/timesheet")) ||
                          (subItem.href === "/me/leave" && pathname.startsWith("/me/leave")) ||
                          (subItem.href === "/me/attendance/logs" && pathname.startsWith("/me/attendance"));

                        return (
                          <Link
                            key={subItem.label}
                            href={subItem.href}
                            onClick={() => {
                              setMeMenuOpen(false);
                              onClose();
                            }}
                            className={cn(
                              "flex items-center justify-between px-4 py-2.5 text-xs font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                              isSubActive
                                ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                                : "text-sidebar-foreground"
                            )}
                          >
                            <span>{subItem.label}</span>
                            {subItem.hasChevron && (
                              <ChevronRight className="size-3.5 text-slate-400" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return placeholder ? (
              <div key={label} aria-disabled="true" title={`${label} coming soon`} className={`${className} cursor-default opacity-75`}>
                {contents}
              </div>
            ) : (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={onClose}
                className={className}
              >
                {contents}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
