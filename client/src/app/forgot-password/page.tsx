"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useAuth } from "@/providers/AuthProvider";

// Keep the recovery flow visually aligned with sign-in while preserving its privacy response.
export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
    } catch {
      // Same response either way, so the form doesn't reveal which emails are registered
    } finally {
      setSent(true);
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-muted/30 p-4">
      <div className="absolute right-4 top-4 sm:right-7 sm:top-6"><ThemeToggle /></div>
      <Card className="w-full max-w-md shadow-md">
        <CardHeader className="border-b">
          <Link href="/" className="mb-2 w-fit text-sm font-semibold">People<span className="text-primary">Sync</span></Link>
          {/* Preserve a clear page heading for assistive technology and page navigation. */}
          <h1 className="text-xl font-semibold">Reset your password</h1>
          <CardDescription>We will send a secure reset link if an account matches that email.</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-4 text-sm leading-6">If an account exists for that email, a reset link is on its way.</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Sending..." : "Send reset link"}
              </Button>
            </form>
          )}
          <Link href="/login" className="mt-4 block text-center text-sm text-muted-foreground hover:underline">
            Back to sign in
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}