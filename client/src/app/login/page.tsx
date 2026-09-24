"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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

export default function LoginPage() {
  const router = useRouter();
  const { firebaseUser, loading, login, loginWithGoogle, loginWithMicrosoft } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* Decorative sunset panel, hidden on small/medium screens like Keka's split login layout */}
      <div className="relative hidden overflow-hidden lg:block lg:w-1/2 xl:w-3/5">
        <div className="absolute inset-0 bg-linear-to-b from-[#1e3a5f] via-[#ff8a4c] to-[#ffd699]" />
        <div className="absolute inset-x-0 top-[38%] h-24 bg-linear-to-b from-[#ffb347]/0 via-[#ffb347]/40 to-transparent" />
        <div className="absolute left-1/4 top-[42%] size-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fff4d6] blur-[2px]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#e8c98a] to-transparent" />
      </div>

      {/* Login form panel */}
      <div className="flex w-full flex-1 items-center justify-center px-4 py-10 sm:p-8 lg:w-1/2 lg:p-10 xl:w-2/5">
        <div className="w-full max-w-sm space-y-5 sm:space-y-6">
          {/* Crop the square logo asset into a circular mark */}
          <Image
            src="/logo-peoplesync.png"
            alt="PeopleSync"
            width={160}
            height={160}
            className="mx-auto size-20 rounded-full object-cover"
            priority
          />
          <h1 className="text-center text-xl font-semibold sm:text-2xl">Login to PeopleSync</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email or Username</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                className="h-11"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
               <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                className="h-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
               <div className="flex items-center justify-between">
              
                <Link href="/forgot-password" className="text-xs text-muted-foreground hover:underline">
                  Forgot password?
                </Link>
              </div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="h-11 w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Continue"}
            </Button>
          </form>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">Or</span>
            <Separator className="flex-1" />
          </div>

          <div className="space-y-3">
            <Button type="button" variant="outline" className="h-11 w-full justify-start gap-3 px-4 font-normal" disabled>
              <Smartphone className="size-4 text-muted-foreground" />
              Continue with Mobile
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-start gap-3 px-4 font-normal"
              onClick={() => handleSocial(loginWithMicrosoft)}
            >
              <MicrosoftIcon />
              Continue with Microsoft
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-start gap-3 px-4 font-normal"
              onClick={() => handleSocial(loginWithGoogle)}
            >
              <GoogleIcon />
              Continue with Google
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}