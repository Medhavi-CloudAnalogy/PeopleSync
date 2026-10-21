"use client";

import { notFound } from "next/navigation";
import { useMe, type Role } from "@/hooks/auth/useMe";

export default function RoleRoute({
  allow,
  children,
}: {
  allow: Role[];
  children: React.ReactNode;
}) {
  const { data: me } = useMe();

  // AuthGuard above has already waited for `me`, so this only covers the brief gap
  if (!me) return null;
  if (!allow.includes(me.role)) notFound();

  return <>{children}</>;
}