import { Globe2, Database, Rocket, Heart } from "lucide-react";

const VALUES = [
  {
    icon: Globe2,
    title: "Global-ready platform",
    description: "Run payroll and compliance across regions under one policy, with a native experience for every employee.",
  },
  {
    icon: Database,
    title: "One system, one data model",
    description: "Every module reads and writes to the same source of truth, so nothing falls out of sync.",
  },
  {
    icon: Rocket,
    title: "Set up in days",
    description: "Guided onboarding and migration tools move your existing data across cleanly and quickly.",
  },
  {
    icon: Heart,
    title: "Built for people, not just HR",
    description: "Configure policies, workflows, and approvals in plain language, without needing IT support.",
  },
];

export default function WhyUs() {
  return (
    <section id="why-us" className="py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            New-age HR software, built the way HR actually works
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="text-center sm:text-left">
              <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-primary/10 sm:mx-0">
                <Icon className="size-5 text-primary" />
              </div>
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
