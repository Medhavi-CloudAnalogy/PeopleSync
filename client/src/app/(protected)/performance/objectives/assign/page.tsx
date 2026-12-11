"use client";

import ObjectivesPage from "@/components/performance/ObjectivesPage";
import { PerformanceError, PerformanceLoading } from "@/components/performance/PerformancePageStates";
import { useMe } from "@/hooks/auth/useMe";

export default function AssignObjectivesRoute() {
  const me = useMe();
  if (me.isLoading) return <PerformanceLoading label="Loading your account" />;
  if (me.error) return <PerformanceError message={me.error.message} onRetry={() => void me.refetch()} />;
  if (me.data?.role !== "MANAGER") {
    return <PerformanceError message="Only managers can assign objectives to employees." />;
  }
  return <ObjectivesPage assignmentMode />;
}
