"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useAuth } from "@/providers/AuthProvider";
import { authErrorMessage } from "@/lib/auth-errors";

// Brand-colored square icon used for the Microsoft social login button.
function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 23 23" className="size-4" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF" />
      <rect x="12" y="12" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

// Google "G" logo used for the Google social login button.
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4c-7.682 0-14.344 4.337-17.694 10.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

// Present the existing sign-in methods in a calm branded layout across both themes.
export default function LoginPage() {
  const router = useRouter();
  const { firebaseUser, loading, login, loginWithGoogle, loginWithMicrosoft } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && firebaseUser) router.replace("/dashboard");
  }, [loading, firebaseUser, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSocial(signIn: () => Promise<void>) {
    setError("");
    try {
      await signIn();
    } catch (err) {
      setError(authErrorMessage(err));
    }
  }

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.05fr_.95fr]">
      <aside className="hidden flex-col justify-between bg-[#5FAE6A] px-10 py-9 text-[#1B3B2E] lg:flex xl:px-14 xl:py-12 dark:bg-[#78B9B5] dark:text-[#F7F4ED]">
        <Link href="/" className="flex w-fit items-center gap-3">
          <Image src="/logo-peoplesync.png" alt="" width={44} height={44} className="size-11 rounded-lg object-cover" />
          <span className="text-base font-semibold">PeopleSync</span>
        </Link>
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/65">People operations workspace</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight text-balance xl:text-5xl">A clearer way to support your people.</h2>
          <p className="mt-5 max-w-md text-base leading-7 text-white/75">
            Keep employee records, teams, and everyday people work connected in one secure place.
          </p>
          <div className="mt-8 flex items-center gap-3 border-t border-white/20 pt-5 text-sm text-white/80">
            <span className="grid size-9 place-items-center rounded-md bg-white/10">PS</span>
            <span>One workspace. Your whole organization.</span>
          </div>
        </div>
        <p className="text-xs text-white/55">PeopleSync · People operations</p>
      {/* Keep the brand story outside the interactive sign-in region. */}
      </aside>

      <main className="login-main relative flex min-w-0 items-center justify-center px-4 py-8 sm:px-8 lg:px-10 lg:py-6">
        <div className="absolute right-4 top-4 sm:right-7 sm:top-6"><ThemeToggle /></div>
        <div className="login-content w-full max-w-sm space-y-4">
          <Image
            src="/logo-peoplesync.png"
            alt="PeopleSync"
            width={112}
            height={112}
            className="login-logo mx-auto size-12 rounded-lg object-cover"
            priority
          />
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Welcome back</p>
            <h1 className="mt-1.5 text-2xl font-semibold sm:text-3xl">Sign in to PeopleSync</h1>
            <p className="login-subtitle mt-1.5 text-sm text-muted-foreground">Use your work account to continue to your workspace.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email or Username</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                className="h-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="h-10 pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
               <div className="flex items-center justify-between">
              
                <Link href="/forgot-password" className="text-xs text-muted-foreground hover:underline">
                  Forgot password?
                </Link>
              </div>
            </div>
            {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Button type="submit" className="h-10 w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Continue"}
            </Button>
          </form>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">Or</span>
            <Separator className="flex-1" />
          </div>

          <div className="login-social space-y-2">
            <Button type="button" variant="outline" className="h-10 w-full justify-center gap-3 px-4 font-normal" disabled>
              <Smartphone className="size-4 text-muted-foreground" />
              Continue with Mobile
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full justify-center gap-3 px-4 font-normal"
              onClick={() => handleSocial(loginWithMicrosoft)}
            >
              <MicrosoftIcon />
              Continue with Microsoft
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full justify-center gap-3 px-4 font-normal"
              onClick={() => handleSocial(loginWithGoogle)}
            >
              <GoogleIcon />
              Continue with Google
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}