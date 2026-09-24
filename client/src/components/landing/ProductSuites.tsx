import {
  Wallet,
  Users,
  UserPlus,
  Clock3,
  Target,
  FolderKanban,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            One platform to unify people, processes, and experiences
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Every module shares the same data model, so information entered once
            flows everywhere it&apos;s needed.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SUITES.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="border-border/70 transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="size-5 text-primary" />
                </div>
                <CardTitle className="mt-3 text-lg">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
