import RoleRoute from "@/components/auth/RoleRoute";
import { HR_ROLES } from "@/lib/roles";

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  return <RoleRoute allow={HR_ROLES}>{children}</RoleRoute>;
}