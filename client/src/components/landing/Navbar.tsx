"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/layout/ThemeToggle";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  { href: "#features", label: "Product" },
  { href: "#why-us", label: "Why PeopleSync" },
];

// Keep public navigation functional, compact, and consistent with the app theme.
export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-base font-semibold">
          <Image src="/logo-peoplesync.png" alt="" width={36} height={36} className="size-9 rounded-lg object-cover" />
          <span>People<span className="text-primary">Sync</span></span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:block"><ThemeToggle /></div>
          <Button asChild size="sm" className="hidden md:inline-flex">
            <Link href="/login">Sign in <ArrowUpRight className="size-4" /></Link>
          </Button>
          <div className="md:hidden"><ThemeToggle /></div>
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="flex flex-col">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <Image src="/logo-peoplesync.png" alt="" width={32} height={32} className="size-8 rounded-lg object-cover" />
                    People<span className="text-primary">Sync</span>
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4">
                  {NAV_LINKS.map((link) => (
                    <a key={link.label} href={link.href} className="rounded-md px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
                      {link.label}
                    </a>
                  ))}
                </nav>
                <div className="mt-auto p-4">
                  <Button asChild className="w-full">
                    <Link href="/login">Sign in <ArrowUpRight className="size-4" /></Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
