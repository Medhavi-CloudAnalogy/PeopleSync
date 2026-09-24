"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthProvider";
import { useMe } from "@/hooks/useMe";

export default function DashboardPage() {
  const { logout } = useAuth();
  const { data: me } = useMe();

  return (
    <div className="p-8 space-y-4">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="text-sm">{me?.email} · {me?.role}</p>
      <Button variant="outline" onClick={logout}>Sign out</Button>
    </div>
  );
}