"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Menu, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  { href: "#features", label: "Product" },
  { href: "#why-us", label: "PeopleOS" },
  { href: "#features", label: "Solutions" },
  { href: "#", label: "Pricing" },
  { href: "#", label: "Resources" },
];

export default function Navbar() {
  return (
    // Dark indigo bar mirrors Keka's navbar treatment regardless of light/dark theme
    <header className="sticky top-0 z-40 bg-[#170b36]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
          <Image src="/logo-peoplesync.png" alt="PeopleSync" width={36} height={36} className="size-9 rounded-full object-cover" />
          People<span className="text-[#a78bfa]">Sync</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link, i) => (
            <a
              key={`${link.label}-${i}`}
              href={link.href}
              className="flex items-center gap-1 text-sm font-medium text-white/80 transition-colors hover:text-white"
            >
              {link.label}
              <ChevronDown className="size-3.5" />
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <span className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-sm text-white/80">
            🇮🇳 IN
            <ChevronDown className="size-3.5" />
          </span>
          <Link href="/login" className="flex items-center gap-1.5 text-sm font-medium text-white hover:text-white/80">
            <User className="size-4" />
            Login
          </Link>
        </div>

        {/* Mobile navigation drawer */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white md:hidden" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Image src="/logo-peoplesync.png" alt="PeopleSync" width={32} height={32} className="size-8 rounded-full object-cover" />
                People<span className="text-primary">Sync</span>
              </SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-4">
              {NAV_LINKS.map((link, i) => (
                <a
                  key={`${link.label}-${i}`}
                  href={link.href}
                  className="flex items-center justify-between rounded-md px-2 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                  <ChevronDown className="size-3.5" />
                </a>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-2 p-4">
              <Button asChild variant="outline" className="w-full">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild className="w-full">
                <Link href="/login">Get Started</Link>
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
