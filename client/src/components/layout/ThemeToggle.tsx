"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// Keep theme switching available in both the authenticated app and public routes.
export default function ThemeToggle() {
  function toggleTheme() {
    const nextIsDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextIsDark);

    try {
      window.localStorage.setItem("peoplesync-theme", nextIsDark ? "dark" : "light");
    } catch {
      // The current page still updates when storage is unavailable.
    }
    window.dispatchEvent(new Event("peoplesync-display-mode"));
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Toggle light and dark theme"
      title="Toggle light and dark theme"
      onClick={toggleTheme}
    >
      <Moon className="size-4 dark:hidden" />
      <Sun className="hidden size-4 dark:block" />
    </Button>
  );
}