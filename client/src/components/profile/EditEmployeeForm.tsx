"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateEmployee, useEmployees, type Employee, type UpdateEmployeeInput } from "@/hooks/employees/useEmployees";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useDesignations } from "@/hooks/organization/useDesignations";
import { useLocations } from "@/hooks/organization/useLocations";
import { useTeams } from "@/hooks/organization/useTeams";
import { NativeSelect } from "@/components/ui/native-select";
import { useOrganizationUnits } from "@/hooks/organization/useOrganization";

function fromEmployee(e: Employee) {
  return {
    firstName: e.firstName,
    lastName: e.lastName,
    middleName: e.profileDetails.middleName ?? "",
    displayName: e.profileDetails.displayName ?? "",
    phone: e.phone ?? "",
    personalEmail: e.personalEmail ?? "",
    dateOfBirth: e.dateOfBirth ?? "",
    gender: e.gender ?? "",
    departmentId: e.department.id,
    designationId: e.designation.id,
    locationId: e.location.id,
    teamId: e.team?.id ?? "",
    managerId: e.manager?.id ?? "",
    secondaryManagerId: e.secondaryManager?.id ?? "",
    costCentreId: e.costCentre?.id ?? "",
    businessUnitId: e.businessUnit?.id ?? "",
    employmentType: e.employmentType ?? "FULL_TIME",
    probationEndsAt: e.probationEndsAt ?? "",
    effectiveAt: "",
    reason: "",
  };
}

// Only send fields that actually changed, and turn "" into an explicit clear for teamId/managerId.
function diff(original: ReturnType<typeof fromEmployee>, form: ReturnType<typeof fromEmployee>) {
  const out: UpdateEmployeeInput = {};
  for (const key of Object.keys(form) as (keyof typeof form)[]) {
    if (form[key] === original[key]) continue;
    if (key === "teamId" || key === "managerId" || key === "secondaryManagerId" || key === "costCentreId" || key === "businessUnitId" || key === "middleName" || key === "displayName") {
      out[key] = form[key]; // "" is sent as-is so the backend can clear the relation
    } else {
      out[key as keyof UpdateEmployeeInput] = (form[key] || undefined) as never;
    }
  }
  return out;
}

export default function EditEmployeeForm({
  employee,
  onDone,
}: {
  employee: Employee;
  onDone: () => void;
}) {
  const original = fromEmployee(employee);
  const [form, setForm] = useState(original);
  const update = useUpdateEmployee(employee.id);

  const departments = useDepartments({ pageSize: 100 });
  const designations = useDesignations({ pageSize: 100 });
  const locations = useLocations({ pageSize: 100 });
  const teams = useTeams({ pageSize: 100, departmentId: form.departmentId || undefined });
  const managers = useEmployees({ pageSize: 100 });
  const costCentres = useOrganizationUnits("costCentres", { pageSize: 100 });
  const businessUnits = useOrganizationUnits("businessUnits", { pageSize: 100 });

  const set = <K extends keyof typeof original>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({
        ...f,
        [key]: e.target.value,
        ...(key === "departmentId" ? { teamId: "" } : {}),
      }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const changes = diff(original, form);
    if (Object.keys(changes).length === 0) return onDone();
    update.mutate(changes, { onSuccess: onDone });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-firstName">First name</Label>
          <Input id="edit-firstName" required value={form.firstName} onChange={set("firstName")} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="edit-secondary-manager">Dotted-line manager</Label>
            <NativeSelect id="edit-secondary-manager" value={form.secondaryManagerId} onChange={set("secondaryManagerId")} className="w-full">
              <option value="">None</option>
              {managers.data?.items.filter((manager) => manager.id !== employee.id && manager.id !== form.managerId).map((manager) => (
                <option key={manager.id} value={manager.id}>{manager.firstName} {manager.lastName}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-cost-centre">Cost centre</Label>
            <NativeSelect id="edit-cost-centre" value={form.costCentreId} onChange={set("costCentreId")} className="w-full">
              <option value="">None</option>
              {costCentres.data?.items.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-business-unit">Business unit</Label>
            <NativeSelect id="edit-business-unit" value={form.businessUnitId} onChange={set("businessUnitId")} className="w-full">
              <option value="">None</option>
              {businessUnits.data?.items.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-effective">Effective date</Label>
            <Input id="edit-effective" type="date" value={form.effectiveAt} onChange={set("effectiveAt")} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-reason">Change reason</Label>
          <Input id="edit-reason" maxLength={500} value={form.reason} onChange={set("reason")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-lastName">Last name</Label>
          <Input id="edit-lastName" required value={form.lastName} onChange={set("lastName")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-middleName">Middle name</Label>
          <Input id="edit-middleName" value={form.middleName} onChange={set("middleName")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-displayName">Display name</Label>
          <Input id="edit-displayName" value={form.displayName} onChange={set("displayName")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-phone">Phone</Label>
          <Input id="edit-phone" value={form.phone} onChange={set("phone")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-personalEmail">Personal email</Label>
          <Input id="edit-personalEmail" type="email" value={form.personalEmail} onChange={set("personalEmail")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-dob">Date of birth</Label>
          <Input id="edit-dob" type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-gender">Gender</Label>
          <NativeSelect id="edit-gender" value={form.gender} onChange={set("gender")} className="w-full">
            <option value="">Prefer not to say</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </NativeSelect>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-department">Department</Label>
          <NativeSelect id="edit-department" required value={form.departmentId} onChange={set("departmentId")} className="w-full">
            {departments.data?.items.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-designation">Designation</Label>
          <NativeSelect id="edit-designation" required value={form.designationId} onChange={set("designationId")} className="w-full">
            {designations.data?.items.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </NativeSelect>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-location">Location</Label>
          <NativeSelect id="edit-location" required value={form.locationId} onChange={set("locationId")} className="w-full">
            {locations.data?.items.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-team">Team</Label>
          <NativeSelect id="edit-team" value={form.teamId} onChange={set("teamId")} disabled={!form.departmentId} className="w-full">
            <option value="">None</option>
            {teams.data?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </NativeSelect>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-manager">Reporting manager</Label>
        <NativeSelect id="edit-manager" value={form.managerId} onChange={set("managerId")} className="w-full">
          <option value="">None</option>
          {managers.data?.items
            .filter((m) => m.id !== employee.id) // an employee can't manage themself
            .map((m) => (
              <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.employeeCode})</option>
            ))}
        </NativeSelect>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-employmentType">Employment type</Label>
          <NativeSelect id="edit-employmentType" value={form.employmentType} onChange={set("employmentType")} className="w-full">
            <option value="FULL_TIME">Full-time</option>
            <option value="PART_TIME">Part-time</option>
            <option value="CONTRACT">Contract</option>
            <option value="INTERN">Intern</option>
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-probation">Probation ends</Label>
          <Input id="edit-probation" type="date" value={form.probationEndsAt} onChange={set("probationEndsAt")} />
        </div>
      </div>

      {update.isError && <p className="text-sm text-destructive">{(update.error as Error).message}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? "Saving..." : "Save changes"}
        </Button>
        <Button type="button" variant="outline" onClick={onDone} disabled={update.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}