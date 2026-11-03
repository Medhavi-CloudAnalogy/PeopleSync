import { Badge } from "@/components/ui/badge";
import type { Project } from "@/hooks/projects/useProjects";

export const PROJECT_MANAGE_ROLES = ["SUPER_ADMIN", "ADMIN", "HR"] as const;

export const STATUS_LABEL: Record<Project["status"], string> = {
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  CLOSED: "Closed",
};

export const KIND_LABEL = {
  BILLABLE: "Billable",
  NON_BILLABLE: "Non-billable",
  LEARNING: "Learning",
} as const;

export function ProjectStatusBadge({ status }: { status: Project["status"] }) {
  const variant = status === "ACTIVE" ? "default" : status === "ON_HOLD" ? "secondary" : "outline";
  return <Badge variant={variant}>{STATUS_LABEL[status]}</Badge>;
}

export const personName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;

export const formatDate = (d: string | null) =>
  d ? new Date(d.length > 10 ? d : `${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "-";
