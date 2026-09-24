"use client";

import { useMe } from "@/hooks/useMe";

export type Role = "SUPER_ADMIN" | "ADMIN" | "HR" | "MANAGER" | "EMPLOYEE";

export default function RoleGate({
  allow,
  children,
  fallback = null,
}: {
  allow: Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { data: me } = useMe();
  if (!me || !allow.includes(me.role as Role)) return <>{fallback}</>;
  return <>{children}</>;
}