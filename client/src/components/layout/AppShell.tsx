"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import AppHeader from "@/components/layout/AppHeader";
import AppSidebar from "@/components/layout/AppSidebar";
import { modeForPath, type NavMode } from "@/components/layout/nav-config";
import { useMe } from "@/hooks/auth/useMe";
import { useNotificationEvents } from "@/hooks/useNotificationEvents";
import { useAuth } from "@/providers/AuthProvider";
import {
  DEFAULT_DATE_FORMAT,
  DISPLAY_MODE_EVENT,
  THEME_COLOR_EVENT,
  THEME_COLOR_KEY,
  getDateFormat,
  subscribeDateFormat,
  type ThemeColor,
} from "@/lib/user-preferences";

const THEME_COLORS: ThemeColor[] = ["purple", "blue", "pink", "green", "orange"];
let currentThemeColor: ThemeColor = "blue";

function subscribeThemeColor(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_COLOR_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_COLOR_EVENT, onChange);
  };
}

function getThemeColorSnapshot(): ThemeColor {
  try {
    const savedColor = window.localStorage.getItem(THEME_COLOR_KEY);
    return THEME_COLORS.find((color) => color === savedColor) ?? "blue";
  } catch {
    return currentThemeColor;
  }
}

function storeThemeColor(color: ThemeColor) {
  currentThemeColor = color;
  try {
    window.localStorage.setItem("peoplesync-accent-color", color);
  } catch {
    // Keep the selected color for this page even if storage is unavailable.
  }
  window.dispatchEvent(new Event(THEME_COLOR_EVENT));
}

function subscribeDisplayMode(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(DISPLAY_MODE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DISPLAY_MODE_EVENT, onChange);
  };
}

function getDisplayModeSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function storeDisplayMode(isDark: boolean) {
  document.documentElement.classList.toggle("dark", isDark);
  try {
    window.localStorage.setItem("peoplesync-theme", isDark ? "dark" : "light");
  } catch {
    // Keep the selected display mode for this page even if storage is unavailable.
  }
  window.dispatchEvent(new Event(DISPLAY_MODE_EVENT));
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const { data: me } = useMe();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState<NavMode | null>(null);
  const themeColor = useSyncExternalStore(subscribeThemeColor, getThemeColorSnapshot, (): ThemeColor => "blue");
  const isDark = useSyncExternalStore(subscribeDisplayMode, getDisplayModeSnapshot, () => false);
  const dateFormat = useSyncExternalStore(subscribeDateFormat, getDateFormat, () => DEFAULT_DATE_FORMAT);
  useNotificationEvents();

  // Portaled UI (dialogs, selects, popovers) renders outside .app-shell, so the accent lives on <html>.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.themeColor = themeColor;
    return () => {
      delete root.dataset.themeColor;
    };
  }, [themeColor]);
  async function handleLogout() {
    await logout();
    queryClient.clear();
    router.replace("/login");
  }

  return (
    <div className="app-shell flex min-h-dvh" data-theme-color={themeColor} data-date-format={dateFormat}>
      <AppSidebar
        role={me?.role}
        mode={selectedWorkspace ?? modeForPath(pathname, me?.role)}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelectMySpace={() => setSelectedWorkspace("my-space")}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          email={me?.email}
          employee={me?.employee}
          role={me?.role}
          isDark={isDark}
          themeColor={themeColor}
          onOpenSidebar={() => setSidebarOpen(true)}
          onSelectWorkspace={setSelectedWorkspace}
          onChangeDisplayMode={storeDisplayMode}
          onChangeThemeColor={storeThemeColor}
          onLogout={() => void handleLogout()}
        />
        <main className="app-main min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
