import type { Role } from "@/hooks/auth/useMe";

export const HR_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
export const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN"];

export const REVIEWER_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"]; // can review regularization requests