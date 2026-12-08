import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CircleDollarSign,
  Headset,
  Inbox,
  LayoutDashboard,
  MapPin,
  MessageCircleMore,
  ScrollText,
  TrendingUp,
  UserRound,
  Users,
  Users2,
  ClipboardCheck,
  FolderKanban,
  FolderOpen,
  GitFork,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import { ADMIN_ROLES, HR_ROLES, REVIEWER_ROLES } from "@/lib/roles";
import type { Role } from "@/hooks/auth/useMe";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  children?: NavItem[];
  roles?: Role[];
  hideForRoles?: Role[];
  placeholder?: boolean;
  badge?: number;
};
export type NavSection = { section: string; items: NavItem[] };
export type NavMode = "my-space" | "admin";

// Placeholder items are static "coming soon" entries; they are hidden for SUPER_ADMIN.
const soon = (label: string, icon: LucideIcon, badge?: number): NavItem => ({
  label,
  href: `#${label.toLowerCase().replace(/\s+/g, "-")}`,
  icon,
  placeholder: true,
  badge,
  hideForRoles: ["SUPER_ADMIN"],
});

const orgMenu: NavItem = {
  label: "Org",
  href: "/organization",
  icon: Building2,
  children: [
    {
      label: "Employees",
      href: "#employees",
      icon: Users2,
      children: [
        { label: "Employee Directory", href: "/org/employees/directory", icon: Users2 },
        { label: "Organization tree", href: "/org/employees/tree", icon: GitFork },
      ],
    },
    {
      label: "Documents",
      href: "#documents",
      icon: FolderOpen,
      children: [
        { label: "Organisation Document", href: "#organisation-document", icon: ScrollText, placeholder: true },
      ],
    },
    { label: "Engage", href: "#engage", icon: MessageCircleMore, placeholder: true },
    { label: "Hiring", href: "#hiring", icon: BriefcaseBusiness, placeholder: true },
  ],
};

export const MY_SPACE: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Me",
    href: "/me/attendance/logs",
    icon: UserRound,
    hideForRoles: ["SUPER_ADMIN"],
  },
  {
    label: "Inbox",
    href: "/inbox",
    icon: Inbox,
    hideForRoles: ["SUPER_ADMIN"],
  },
  {
    label: "Team Timesheets",
    href: "/timesheets/team",
    icon: ClipboardCheck,
    roles: ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"],
  },
  {
    label: "Review Queue",
    href: "/timesheets/queue",
    icon: ListChecks,
    roles: ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"],
  },
  {
    label: "Attendance Reviews",
    href: "/attendance/regularizations",
    icon: ClipboardCheck,
    roles: REVIEWER_ROLES,
  },
  {
    label: "Projects",
    href: "/projects",
    icon: FolderKanban,
    roles: ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"],
  },
  soon("My Team", Users),
  soon("My Finances", CircleDollarSign),
  orgMenu,
  soon("Helpdesk", Headset),
  soon("Performance", TrendingUp),
];

export const ADMIN: NavSection[] = [
  {
    section: "People",
    items: [
      { label: "Employees", href: "/employees", icon: Users2, roles: HR_ROLES },
      { label: "Teams", href: "/teams", icon: Users, roles: HR_ROLES },
    ],
  },
  {
    section: "Organization",
    items: [
      orgMenu,
      {
        label: "Departments",
        href: "/departments",
        icon: Building2,
        roles: HR_ROLES,
      },
      {
        label: "Designations",
        href: "/designations",
        icon: BadgeCheck,
        roles: HR_ROLES,
      },
      { label: "Locations", href: "/locations", icon: MapPin, roles: HR_ROLES },
      { label: "Cost centres", href: "/cost-centres", icon: CircleDollarSign, roles: HR_ROLES },
      { label: "Business units", href: "/business-units", icon: Building2, roles: HR_ROLES },
    ],
  },
  {
    section: "Time and Leave",
    items: [
      { label: "Team Timesheets", href: "/timesheets/team", icon: ClipboardCheck, roles: ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"] },
      { label: "Review Queue", href: "/timesheets/queue", icon: ListChecks, roles: ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"] },
      { label: "Attendance Reviews", href: "/attendance/regularizations", icon: ClipboardCheck, roles: REVIEWER_ROLES },
      { label: "Projects", href: "/projects", icon: FolderKanban, roles: ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"] },
    ],
  },
  {
    section: "System",
    items: [
      {
        label: "Audit log",
        href: "/audit-log",
        icon: ScrollText,
        roles: ADMIN_ROLES,
      },
    ],
  },
];

// Tabs shown inside the Me area (rendered by me/layout.tsx).
export const ME_TABS = [
  {
    key: "attendance",
    label: "Attendance",
    href: "/me/attendance/logs",
    match: "/me/attendance",
  },
  {
    key: "timesheet",
    label: "Timesheet",
    href: "/me/timesheet/all-timesheets?fromTimesheet=false",
    match: "/me/timesheet",
  },
  { key: "leave", label: "Leave", href: "/me/leave", match: "/me/leave" },
] as const;

export const ME_PERFORMANCE_TAB = {
  label: "Performance",
  href: "/me/performance/objectives",
  match: "/me/performance",
} as const;

export const isVisible = (item: NavItem, role?: Role) =>
  !!role &&
  (!item.roles || item.roles.includes(role)) &&
  !item.hideForRoles?.includes(role);

export const isActivePath = (pathname: string, href: string) => {
  const base = href.split("?")[0];
  return pathname === base || pathname.startsWith(`${base}/`);
};

export function visibleAdminSections(role?: Role): NavSection[] {
  return ADMIN.map((s) => ({
    ...s,
    items: s.items.filter((i) => isVisible(i, role)),
  })).filter((s) => s.items.length > 0);
}

export const HOME: NavItem = {
  label: "Home",
  href: "/dashboard",
  icon: LayoutDashboard,
};

// Mode comes from the URL: any admin page puts the user in Admin mode, so refresh and bookmarks work.
export function modeForPath(pathname: string): NavMode {
  return isActivePath(pathname, "/admin") ||
    ADMIN.some((s) => s.items.some((i) => isActivePath(pathname, i.href)))
    ? "admin"
    : "my-space";
}

export const ADMIN_HOME = "/employees";
export const MY_SPACE_HOME = "/dashboard";
