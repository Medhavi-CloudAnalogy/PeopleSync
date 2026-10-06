import Link from "next/link";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/layout/ThemeToggle";

// Give public 404 visitors a clear branded recovery path and theme control.
export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 bg-muted/30 p-8 text-center">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <span className="text-xs font-semibold uppercase text-primary">PeopleSync</span>
      <h1 className="text-6xl font-semibold">404</h1>
      <p className="max-w-sm text-sm leading-6 text-muted-foreground">This page could not be found. The link may be outdated or the address may be incorrect.</p>
      <Button asChild className="mt-2"><Link href="/">Return to PeopleSync</Link></Button>
    </main>
  );
}