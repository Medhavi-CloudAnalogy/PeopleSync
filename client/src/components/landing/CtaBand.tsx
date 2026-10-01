import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ScrollReveal from "./ScrollReveal";

export default function CtaBand() {
  return (
    <section className="bg-[#5FAE6A] text-[#1B3B2E] dark:bg-[#78B9B5] dark:text-[#F7F4ED]">
      <ScrollReveal className="mx-auto flex max-w-7xl flex-col gap-7 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8 lg:py-16">
        <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase text-white/65">PeopleSync workspace</p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight text-balance sm:text-4xl">
          See how everything stays in sync, as things change
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
          From onboarding to exits, PeopleSync keeps work moving without follow-ups or gaps.
        </p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" variant="secondary" className="h-11 w-full px-6 sm:w-auto">
            <Link href="/login">
              Get Started
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </ScrollReveal>
    </section>
  );
}
