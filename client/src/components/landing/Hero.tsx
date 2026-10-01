import Link from "next/link";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CircleCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// Show PeopleSync as a real operations product instead of a generic gradient mockup.
export default function Hero() {
  return (
    <section className="border-b bg-muted/35">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14 lg:px-8 lg:py-20">
        <div className="max-w-xl">
          <Badge variant="secondary" className="home-enter rounded-md px-2.5 py-1">People operations, all in sync</Badge>
          <h1 className="home-enter home-delay-1 mt-5 text-5xl font-semibold leading-[1.04] text-balance sm:text-6xl">PeopleSync</h1>
          <p className="home-enter home-delay-2 mt-4 text-xl font-medium text-foreground/85 sm:text-2xl">People management built around your team.</p>
          <p className="home-enter home-delay-3 mt-5 max-w-lg text-base leading-7 text-muted-foreground">
            Bring employee records, organizational structure, and day-to-day people operations into one clear workspace.
          </p>
          <div className="home-enter home-delay-4 mt-7 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11 w-full px-5 sm:w-auto">
              <Link href="/login">Open PeopleSync <ArrowUpRight className="size-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11 w-full px-5 sm:w-auto">
              <Link href="#features">Explore the platform <ArrowRight className="size-4" /></Link>
            </Button>
          </div>
          <ul className="home-enter home-delay-5 mt-7 flex flex-col gap-2.5 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-5">
            {["Connected employee records", "Clear org structure", "Secure role-based access"].map((item) => (
              <li key={item} className="flex items-center gap-2"><CircleCheck className="size-4 text-primary" />{item}</li>
            ))}
          </ul>
        </div>

        <div className="home-dashboard-card min-w-0 overflow-hidden rounded-lg border bg-card shadow-xl shadow-foreground/8">
          <div className="flex items-center justify-between border-b px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Users className="size-4" /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">People overview</p>
                <p className="text-xs text-muted-foreground">Organization snapshot</p>
              </div>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground sm:inline-flex">
            <span className="home-live-dot size-1.5 rounded-full bg-primary" /> Live workspace
            </span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y sm:grid-cols-3 sm:divide-y-0">
            {[
              { label: "People", value: "128", icon: Users },
              { label: "Departments", value: "08", icon: BriefcaseBusiness },
              { label: "Active records", value: "124", icon: CircleCheck },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="min-w-0 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-muted-foreground"><span className="truncate text-xs">{label}</span><Icon className="size-4 shrink-0" /></div>
                <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <div className="border-t p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div><p className="text-sm font-semibold">Recently joined</p><p className="mt-0.5 text-xs text-muted-foreground">Your newest team members</p></div>
              <span className="text-xs font-medium text-primary">This month</span>
            </div>
            <div className="space-y-1">
              {[
                { initials: "AM", name: "Aarav Mehta", role: "Product · Design" },
                { initials: "SK", name: "Sara Khan", role: "People · Operations" },
                { initials: "JR", name: "Jordan Reed", role: "Engineering · Platform" },
              ].map((person) => (
                <div key={person.name} className="home-person-row flex min-w-0 items-center gap-3 rounded-md px-2 py-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-[10px] font-semibold text-accent-foreground">{person.initials}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{person.name}</span><span className="block truncate text-xs text-muted-foreground">{person.role}</span></span>
                  <span className="hidden text-xs text-muted-foreground sm:block">Joined recently</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
