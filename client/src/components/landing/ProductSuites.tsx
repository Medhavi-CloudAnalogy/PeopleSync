import {
  Wallet,
  Users,
  UserPlus,
  Clock3,
  Target,
  FolderKanban,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const SUITES = [
  {
    icon: Wallet,
    title: "Payroll",
    description: "Run accurate payroll every cycle with attendance, leave, and salary inputs synced live.",
  },
  {
    icon: Users,
    title: "Core HR",
    description: "Keep employee records, org structures, and documents in one connected place.",
  },
  {
    icon: UserPlus,
    title: "Hiring & Onboarding",
    description: "Move candidates from job post to first day with sourcing, interviews, and pre-boarding.",
  },
  {
    icon: Clock3,
    title: "Time & Attendance",
    description: "Track attendance, leave, and shifts across offices and field teams automatically.",
  },
  {
    icon: Target,
    title: "Performance",
    description: "Connect goals, reviews, and continuous feedback so managers act during the cycle, not after.",
  },
  {
    icon: FolderKanban,
    title: "Project Operations",
    description: "Plan projects, allocate resources, and track billable hours against margins.",
  },
];

export default function ProductSuites() {
  return (
    <section id="features" className="border-t border-border/60 bg-muted/30 py-16 sm:py-20 lg:py-24">
      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="home-enter home-delay-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="max-w-2xl text-3xl font-semibold sm:text-4xl">
            One platform to unify people, processes, and experiences
          </h2>
          <p className="max-w-md text-sm leading-6 text-muted-foreground sm:text-right">
            Every module shares the same data model, so information entered once
            flows everywhere it&apos;s needed.
          </p>
        </div>

        <ol className="mt-10 grid grid-cols-1 border-t sm:grid-cols-2 lg:grid-cols-3">
          {SUITES.map(({ icon: Icon, title, description }, index) => (
            <li key={title} style={{ transitionDelay: `${index * 75}ms` }} className="home-stagger-item group min-w-0 border-b py-6 sm:px-5 sm:first:pl-0 sm:nth-[2n+1]:pl-0 lg:nth-[2n+1]:pl-5 lg:nth-[3n+1]:pl-0">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold tabular-nums text-primary">0{index + 1}</span>
                <Icon className="size-4 text-muted-foreground transition-colors group-hover:text-primary" />
              </div>
              <h3 className="mt-6 text-lg font-semibold transition-colors group-hover:text-primary">{title}</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
            </li>
          ))}
        </ol>
      </ScrollReveal>
    </section>
  );
}
