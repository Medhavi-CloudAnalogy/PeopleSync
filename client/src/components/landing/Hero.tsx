import Link from "next/link";
import { ArrowRight, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Soft brand-colored glow behind the hero content */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center">
        <div className="h-96 w-xl rounded-full bg-primary/10 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:py-28 lg:px-8">
        <div className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
          <Badge variant="secondary" className="rounded-full px-3 py-1">
            Modern people platform for growing teams
          </Badge>

          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            HR software, built the way your team actually works
          </h1>

          <p className="mt-5 text-base text-muted-foreground sm:text-lg">
            PeopleSync brings payroll, hiring, attendance, and performance into one
            connected platform, so HR teams spend less time on busywork and more
            time on people.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
            <Button asChild size="lg" className="h-11 w-full px-6 sm:w-auto">
              <Link href="/login">
                Get Started
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11 w-full px-6 sm:w-auto">
              <Link href="#features">See how it works</Link>
            </Button>
          </div>

          <ul className="mt-8 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
            {["No credit card required", "Set up in days", "Cancel anytime"].map((item) => (
              <li key={item} className="flex items-center justify-center gap-1.5 sm:justify-start">
                <CircleCheck className="size-4 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Stylized product preview standing in for a dashboard screenshot */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute -inset-4 -z-10 rounded-3xl bg-linear-to-br from-primary/20 via-transparent to-primary/10 blur-2xl" />
          <div className="rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-destructive/50" />
              <span className="size-2.5 rounded-full bg-[#ffb347]/70" />
              <span className="size-2.5 rounded-full bg-primary/40" />
            </div>
            <div className="mt-4 space-y-3">
              <div className="h-4 w-2/3 rounded-full bg-muted" />
              <div className="h-24 rounded-xl bg-muted/70" />
              <div className="grid grid-cols-3 gap-3">
                <div className="h-16 rounded-xl bg-muted/70" />
                <div className="h-16 rounded-xl bg-primary/15" />
                <div className="h-16 rounded-xl bg-muted/70" />
              </div>
              <div className="h-4 w-1/2 rounded-full bg-muted" />
              <div className="h-4 w-1/3 rounded-full bg-muted" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
