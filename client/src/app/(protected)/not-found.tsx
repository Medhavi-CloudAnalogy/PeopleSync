import Link from "next/link";
import { Button } from "@/components/ui/button";

// Keep protected 404 recovery inside the authenticated workspace shell.
export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <span className="text-xs font-semibold uppercase text-primary">PeopleSync workspace</span>
      <h1 className="text-6xl font-semibold">404</h1>
      <p className="max-w-sm text-sm leading-6 text-muted-foreground">This workspace page could not be found. Return to the dashboard to continue.</p>
      <Button asChild className="mt-2"><Link href="/dashboard">Back to dashboard</Link></Button>
    </div>
  );
}
