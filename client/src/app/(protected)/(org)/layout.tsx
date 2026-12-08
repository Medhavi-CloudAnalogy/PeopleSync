import RoleRoute from "@/components/auth/RoleRoute";
export default function OrgLayout({ children }: { children: React.ReactNode }) {
  return <RoleRoute allow={["SUPER_ADMIN", "ADMIN", "HR", "MANAGER", "EMPLOYEE"]}>{children}</RoleRoute>;
}