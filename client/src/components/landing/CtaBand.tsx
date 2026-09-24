import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CtaBand() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24">
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary to-primary/70 px-6 py-14 text-center sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -top-16 -right-16 size-64 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 size-64 rounded-full bg-white/10 blur-3xl" />

        <h2 className="text-3xl font-semibold tracking-tight text-primary-foreground sm:text-4xl">
          See how everything stays in sync, as things change
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm text-primary-foreground/80 sm:text-base">
          From onboarding to exits, PeopleSync keeps work moving without follow-ups or gaps.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" variant="secondary" className="h-11 w-full px-6 sm:w-auto">
            <Link href="/login">
              Get Started
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
