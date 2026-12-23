"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ADMIN_ROLES } from "@/lib/roles";
import { BriefcaseBusiness, Check, ChevronRight, LogOut, Menu, Moon, Palette, Search, Settings, ShieldCheck, Sun, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { Me, Role } from "@/hooks/auth/useMe";
import { MY_PROFILE_TAB, type NavMode } from "@/components/layout/nav-config";
import { THEME_COLORS, type ThemeColor } from "@/lib/user-preferences";

export type { ThemeColor } from "@/lib/user-preferences";

export default function AppHeader({
  email,
  employee,
  role,
  isDark,
  themeColor,
  onOpenSidebar,
  onSelectWorkspace,
  onChangeDisplayMode,
  onChangeThemeColor,
  onLogout,
}: {
  email?: string;
  employee?: Me["employee"];
  role?: Role;
  isDark: boolean;
  themeColor: ThemeColor;
  onOpenSidebar: () => void;
  onSelectWorkspace: (mode: Extract<NavMode, "role" | "admin">) => void;
  onChangeDisplayMode: (isDark: boolean) => void;
  onChangeThemeColor: (color: ThemeColor) => void;
  onLogout: () => void;
}) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileSubmenu, setProfileSubmenu] = useState<"display" | "color" | null>(null);
  const [searchText, setSearchText] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  function selectDisplayMode(dark: boolean) {
    onChangeDisplayMode(dark);
    setProfileMenuOpen(false);
    setProfileSubmenu(null);
  }

  function selectThemeColor(color: ThemeColor) {
    onChangeThemeColor(color);
    setProfileMenuOpen(false);
    setProfileSubmenu(null);
  }

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
        setProfileSubmenu(null);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [profileMenuOpen]);

  return (
    <header className="app-theme-header app-header sticky top-0 z-20 flex h-[60px] min-h-[60px] shrink-0 items-center gap-3 px-3 text-white sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="text-white hover:bg-white/10 hover:text-white md:hidden"
        onClick={onOpenSidebar}
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </Button>
      <p className="hidden min-w-0 max-w-[min(34vw,430px)] truncate text-sm font-bold  tracking-wide lg:block">
        PeopleSync - HRMS
      </p>
      <form
        role="search"
        className="app-header-search mx-auto flex h-10 min-w-0 w-full max-w-[600px] items-center gap-3 rounded-full px-3 text-white shadow-inner sm:h-[50px] sm:px-4 lg:absolute lg:left-1/2 lg:w-[min(42vw,600px)] lg:-translate-x-1/2"
        onSubmit={(event) => event.preventDefault()}
      >
        <Search className="size-[18px] shrink-0 text-white/60" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search employees or actions"
          placeholder="Search employees or actions (Ex: Apply Leave)"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60"
        />
        <kbd className="hidden shrink-0 rounded-full bg-black/20 px-3 py-1 text-xs font-medium text-white/90 sm:inline-flex">
          Alt + K
        </kbd>
      </form>
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
        <NotificationBell />
        <div className="relative" ref={profileMenuRef}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open profile menu"
            aria-expanded={profileMenuOpen}
            aria-haspopup="true"
            title={email ?? "Profile menu"}
            className="app-header-profile size-10 overflow-hidden rounded-full border border-white/30 p-0 text-white hover:bg-white/10 hover:text-white sm:size-11"
            onClick={() => {
              setProfileMenuOpen((isOpen) => !isOpen);
              setProfileSubmenu(null);
            }}
          >
            <Avatar className="size-full after:border-0" aria-hidden="true">
              {employee?.profilePhotoUrl && <AvatarImage src={employee.profilePhotoUrl} alt="" referrerPolicy="no-referrer" />}
              <AvatarFallback className="bg-transparent font-semibold text-current">
                {employee ? `${employee.firstName[0] ?? ""}${employee.lastName[0] ?? ""}` : email?.charAt(0).toUpperCase() ?? "P"}
              </AvatarFallback>
            </Avatar>
          </Button>
          {profileMenuOpen && (
            <div
              role="menu"
              aria-label="Profile menu"
              className="app-profile-menu absolute right-0 top-[calc(100%+10px)] z-50 w-[min(300px,calc(100vw-24px))] rounded-md border p-2.5 shadow-xl"
            >
              <div className="mb-2 border-b px-3 pb-3 pt-1">
                <p className="truncate text-sm font-medium">{email ?? "PeopleSync account"}</p>
                <p className="mt-0.5 text-xs capitalize">{role?.toLowerCase() ?? "Workspace"}</p>
              </div>
              {(role === "HR" || role === "MANAGER") && (
                <Link
                  href="/timesheets/team"
                  role="menuitem"
                  onClick={() => {
                    onSelectWorkspace("role");
                    setProfileMenuOpen(false);
                  }}
                  className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
                >
                  <BriefcaseBusiness className="size-5" />
                  <span className="flex-1">{role === "HR" ? "HR" : "Manager"}</span>
                </Link>
              )}
              {role && ADMIN_ROLES.includes(role) && (
                <Link
                  href="/admin"
                  role="menuitem"
                  onClick={() => {
                    onSelectWorkspace("admin");
                    setProfileMenuOpen(false);
                  }}
                  className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
                >
                  <ShieldCheck className="size-5" />
                  <span className="flex-1">Admin</span>
                </Link>
              )}
              <Link
                href={MY_PROFILE_TAB.href}
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setProfileSubmenu(null);
                }}
                className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
              >
                <UserRound className="size-5" />
                <span className="flex-1">My profile</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                aria-expanded={profileSubmenu === "display"}
                onClick={() => setProfileSubmenu(profileSubmenu === "display" ? null : "display")}
                className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
              >
                {isDark ? <Moon className="size-5" /> : <Sun className="size-5" />}
                <span className="flex-1">Display mode</span>
                <ChevronRight className="size-4" />
              </button>
              {profileSubmenu === "display" && (
                <div className="app-profile-submenu absolute right-full top-[72px] mr-2 w-48 rounded-md border p-1.5">
                  {[{ label: "Light", dark: false }, { label: "Dark", dark: true }].map(({ label, dark }) => (
                    <button
                      key={label}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isDark === dark}
                      onClick={() => selectDisplayMode(dark)}
                      className="app-profile-item flex w-full items-center gap-3 rounded px-2 py-2 text-left text-sm"
                    >
                      {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
                      <span className="flex-1">{label}</span>
                      {isDark === dark && <Check className="size-4" />}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                role="menuitem"
                aria-expanded={profileSubmenu === "color"}
                onClick={() => setProfileSubmenu(profileSubmenu === "color" ? null : "color")}
                className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
              >
                <Palette className="size-5" />
                <span className="flex-1">Theme color</span>
                <ChevronRight className="size-4" />
              </button>
              {profileSubmenu === "color" && (
                <div className="app-profile-submenu absolute right-full top-[124px] mr-2 w-48 rounded-md border p-1.5">
                  {THEME_COLORS.map(({ id, label, swatch }) => (
                    <button
                      key={id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={themeColor === id}
                      onClick={() => selectThemeColor(id)}
                      className="app-profile-item flex w-full items-center gap-3 rounded px-2 py-2 text-left text-sm"
                    >
                      <span className="size-5 rounded-[5px]" style={{ backgroundColor: swatch }} />
                      <span className="flex-1">{label}</span>
                      {themeColor === id && <Check className="size-4" />}
                    </button>
                  ))}
                </div>
              )}
              <Link
                href="/user-preferences"
                role="menuitem"
                onClick={() => setProfileMenuOpen(false)}
                className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
              >
                <Settings className="size-5" />
                <span className="flex-1">User preferences</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={onLogout}
                className="app-profile-item flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm"
              >
                <LogOut className="size-5" />
                <span className="flex-1">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
