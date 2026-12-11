"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import RoleRoute from "@/components/auth/RoleRoute";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FinanceError, FinanceLoading, errorMessage } from "@/components/finances/FinanceStates";
import PayrollProfilePanel from "@/components/finances/admin/PayrollProfilePanel";
import IdentityPanel from "@/components/finances/admin/IdentityPanel";
import SalaryPanel from "@/components/finances/admin/SalaryPanel";
import PayslipsPanel from "@/components/finances/admin/PayslipsPanel";
import { useEmployee } from "@/hooks/employees/useEmployees";
import { useEmployeeFinance } from "@/hooks/finances/useEmployeeFinance";
import { HR_ROLES } from "@/lib/roles";

const TABS = [
  { value: "profile", label: "Payroll profile" },
  { value: "identity", label: "Identity" },
  { value: "salary", label: "Salary" },
  { value: "payslips", label: "Payslips" },
] as const;

function PayrollManager() {
  const { id } = useParams<{ id: string }>();
  const { data: employee } = useEmployee(id);
  const { data, isLoading, error, refetch } = useEmployeeFinance(id);

  const name = employee ? `${employee.firstName} ${employee.lastName}` : "Employee";

  return (
    <div className="space-y-4 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title={`${name} · Payroll`}
        description="Payroll profile, identity documents, salary and payslips. Employees see this under My Finances."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/employees/${id}`}><ArrowLeft className="size-4" />Back to employee</Link>
          </Button>
        }
      />

      {isLoading && <FinanceLoading label="Loading payroll data" />}
      {!isLoading && (error || !data) && (
        <FinanceError message={errorMessage(error, "Could not load payroll data.")} onRetry={() => void refetch()} />
      )}

      {data && (
        <Tabs defaultValue="profile" className="gap-6">
          <TabsList className="w-full justify-start gap-6 overflow-x-auto border-b border-border" aria-label="Payroll sections">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="-mb-px h-10 shrink-0 border-b-2 border-transparent text-sm text-muted-foreground data-[state=active]:border-primary data-[state=active]:font-medium data-[state=active]:text-foreground"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="profile">
            <PayrollProfilePanel employeeId={id} profile={data.payrollProfile} />
          </TabsContent>
          <TabsContent value="identity">
            <IdentityPanel employeeId={id} documents={data.identityDocuments} />
          </TabsContent>
          <TabsContent value="salary">
            <SalaryPanel employeeId={id} revisions={data.revisions} />
          </TabsContent>
          <TabsContent value="payslips">
            <PayslipsPanel employeeId={id} payslips={data.payslips} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

export default function EmployeePayrollPage() {
  return (
    <RoleRoute allow={HR_ROLES}>
      <PayrollManager />
    </RoleRoute>
  );
}
