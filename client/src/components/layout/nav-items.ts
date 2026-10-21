import { LayoutDashboard, Building2, Briefcase, MapPin, type LucideIcon } from "lucide-react";
import type { Role } from "@/hooks/auth/useMe";

export type NavItem = { label: string; href: string; icon: LucideIcon; roles?: Role[] };

// Add new pages here. `roles` hides the link for other users (UI only; the backend still enforces access).
export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Departments", href: "/departments", icon: Building2 },
  { label: "Designations", href: "/designations", icon: Briefcase },
  { label: "Locations", href: "/locations", icon: MapPin },
];