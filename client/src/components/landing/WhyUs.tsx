import { Globe2, Database, Rocket, Heart } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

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
    <section id="why-us" className="border-y bg-background py-16 sm:py-20 lg:py-24">
      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="home-enter home-delay-2 mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold sm:text-4xl">
            New-age HR software, built the way HR actually works
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, description }, index) => (
            <div key={title} style={{ transitionDelay: `${index * 85}ms` }} className="home-stagger-item py-6 first:pt-0 last:pb-0 sm:px-6 sm:py-0 sm:first:pl-0 sm:last:pr-0">
              <div className="flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                <Icon className="size-5 text-primary" />
              </div>
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
