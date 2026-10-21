"use client";

import { useMe, type Role } from "@/hooks/auth/useMe";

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
  if (!me || !allow.includes(me.role)) return <>{fallback}</>;
  return <>{children}</>;
}