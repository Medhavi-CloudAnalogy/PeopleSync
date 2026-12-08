"use client";

import Link from "next/link";
import { useDirectReports, useReportingChain } from "@/hooks/directory/useDirectory";
import { useEmployeeOrganizationHistory } from "@/hooks/organization/useOrganization";
import type { Employee } from "@/hooks/employees/useEmployees";

export default function EmployeeOrganizationSection({ employee }: { employee: Employee }) {
  const chain = useReportingChain(employee.id);
  const reports = useDirectReports({ employeeId: employee.id, pageSize: 10 });
  const history = useEmployeeOrganizationHistory(employee.id);

  return (
    <>
      <section className="space-y-4 border-t border-border/80 py-5">
        <h2 className="text-base font-semibold">Reporting relationships</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-medium">Reporting chain</h3>
            {!chain.data?.length && <p className="mt-3 text-sm text-muted-foreground">No reporting manager assigned.</p>}
            <ol className="mt-3 space-y-2">
              {chain.data?.map((person) => (
                <li key={person.id}>
                  <Link href={`/employees/${person.id}`} className="text-sm font-medium text-primary">{person.fullName}</Link>
                  <span className="ml-2 text-xs text-muted-foreground">{person.designation}</span>
                </li>
              ))}
            </ol>
            {employee.secondaryManager && (
              <p className="mt-3 border-t pt-3 text-sm">
                Dotted-line manager: <Link href={`/employees/${employee.secondaryManager.id}`} className="font-medium text-primary">{employee.secondaryManager.firstName} {employee.secondaryManager.lastName}</Link>
              </p>
            )}
          </div>
          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-medium">Direct reports ({reports.data?.total ?? 0})</h3>
            <div className="mt-3 space-y-2">
              {reports.data?.items.map((person) => (
                <Link key={person.id} href={`/employees/${person.id}`} className="block text-sm">
                  <span className="font-medium text-primary">{person.fullName}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{person.designation}</span>
                </Link>
              ))}
              {!reports.data?.items.length && <p className="text-sm text-muted-foreground">No direct reports.</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4 border-t border-border/80 py-5">
        <h2 className="text-base font-semibold">Organizational assignments</h2>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div><dt className="text-xs text-muted-foreground">Business unit</dt><dd className="text-sm font-medium">{employee.businessUnit?.name ?? "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Cost centre</dt><dd className="text-sm font-medium">{employee.costCentre?.name ?? "—"}</dd></div>
        </dl>
        <div className="overflow-x-auto">
          <table className="w-full min-w-170 text-left text-sm">
            <thead><tr className="border-b text-muted-foreground"><th className="py-2">Field</th><th className="py-2">Previous</th><th className="py-2">New</th><th className="py-2">Effective</th><th className="py-2">Reason / changed by</th></tr></thead>
            <tbody>
              {history.data?.map((entry) => (
                <tr key={entry.id} className="border-b last:border-0">
                  <td className="py-3 font-medium">{humanize(entry.field)}</td>
                  <td className="py-3 text-muted-foreground">{entry.oldValue ?? "—"}</td>
                  <td className="py-3">{entry.newValue ?? "—"}</td>
                  <td className="py-3">{entry.effectiveAt}</td>
                  <td className="py-3 text-muted-foreground"><span className="block">{entry.reason ?? "—"}</span><span className="text-xs">{entry.changedBy}</span></td>
                </tr>
              ))}
              {!history.data?.length && <tr><td colSpan={5} className="py-4 text-muted-foreground">No organizational history recorded.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

const humanize = (value: string) => value.replace("Id", "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (letter) => letter.toUpperCase());
