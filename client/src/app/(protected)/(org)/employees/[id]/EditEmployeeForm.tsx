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

function fromEmployee(e: Employee) {
  return {
    firstName: e.firstName,
    lastName: e.lastName,
    phone: e.phone ?? "",
    personalEmail: e.personalEmail ?? "",
    dateOfBirth: e.dateOfBirth ?? "",
    gender: e.gender ?? "",
    departmentId: e.department.id,
    designationId: e.designation.id,
    locationId: e.location.id,
    teamId: e.team?.id ?? "",
    managerId: e.manager?.id ?? "",
    employmentType: e.employmentType ?? "FULL_TIME",
    probationEndsAt: e.probationEndsAt ?? "",
  };
}

// Only send fields that actually changed, and turn "" into an explicit clear for teamId/managerId.
function diff(original: ReturnType<typeof fromEmployee>, form: ReturnType<typeof fromEmployee>) {
  const out: UpdateEmployeeInput = {};
  for (const key of Object.keys(form) as (keyof typeof form)[]) {
    if (form[key] === original[key]) continue;
    if (key === "teamId" || key === "managerId") {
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
        <div className="space-y-2">
          <Label htmlFor="edit-lastName">Last name</Label>
          <Input id="edit-lastName" required value={form.lastName} onChange={set("lastName")} />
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