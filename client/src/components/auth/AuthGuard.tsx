"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthProvider";
import { useMe } from "@/hooks/auth/useMe";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { firebaseUser, loading, logout } = useAuth();
  const me = useMe();

  useEffect(() => {
    if (!loading && !firebaseUser) router.replace("/login");
  }, [loading, firebaseUser, router]);

  if (loading || !firebaseUser || me.isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading...</div>;
  }

  // Signed in with Firebase, but no active PeopleSync account behind it
  if (me.isError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <p className="text-sm">Your account has no access to PeopleSync. Contact your administrator.</p>
        <Button variant="outline" onClick={logout}>Sign out</Button>
      </div>
    );
  }

  return <>{children}</>;
}