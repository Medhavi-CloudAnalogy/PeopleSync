"use client";

import RoleRoute from "@/components/auth/RoleRoute";
import PageHeader from "@/components/common/PageHeader";
import { ADMIN_ROLES } from "@/lib/roles";

export default function AdminDashboardPage() {
  return (
    <RoleRoute allow={ADMIN_ROLES}>
      <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader title="Admin" description="Manage people, organization structure and system records from the sidebar." />
      </div>
    </RoleRoute>
  );
}
