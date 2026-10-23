"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import PageHeader from "@/components/common/PageHeader";
import { useCreateEmployee, useEmployees, type CreateEmployeeInput } from "@/hooks/employees/useEmployees";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useDesignations } from "@/hooks/organization/useDesignations";
import { useLocations } from "@/hooks/organization/useLocations";
import { useTeams } from "@/hooks/organization/useTeams";

const empty: CreateEmployeeInput = {
  email: "",
  firstName: "",
  lastName: "",
  phone: "",
  personalEmail: "",
  dateOfBirth: "",
  departmentId: "",
  designationId: "",
  locationId: "",
  teamId: "",
  managerId: "",
  employmentType: "FULL_TIME",
  joinedAt: "",
  probationEndsAt: "",
};

// Strip optional fields the user left blank, so empty strings never reach a Zod refine or an ID lookup.
function toInput(form: typeof empty): CreateEmployeeInput {
  const clean = Object.fromEntries(
    Object.entries(form).map(([k, v]) => [k, v === "" ? undefined : v])
  ) as unknown as CreateEmployeeInput;
  return clean;
}

// Make the employee form comfortable on mobile without changing its field or submit behavior.
export default function NewEmployeeForm() {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const create = useCreateEmployee();

  const departments = useDepartments({ pageSize: 100 });
  const designations = useDesignations({ pageSize: 100 });
  const locations = useLocations({ pageSize: 100 });
  const teams = useTeams({ pageSize: 100, departmentId: form.departmentId || undefined });
  const managers = useEmployees({ pageSize: 100 });

  const set = <K extends keyof typeof empty>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({
        ...f,
        [key]: e.target.value,
        ...(key === "departmentId" ? { teamId: "" } : {}), // team choices depend on department
      }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(toInput(form), {
      onSuccess: () => router.push("/employees"),
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Add employee" description="Create a people record with the information your team needs." />
      <Card>
        <CardHeader>
          <CardTitle>Employee details</CardTitle>
          <CardDescription>Complete the required fields before saving.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" required value={form.firstName} onChange={set("firstName")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" required value={form.lastName} onChange={set("lastName")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" required value={form.email} onChange={set("email")} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={form.phone} onChange={set("phone")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="personalEmail">Personal email</Label>
                <Input id="personalEmail" type="email" value={form.personalEmail} onChange={set("personalEmail")} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date of birth</Label>
                <Input id="dateOfBirth" type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <select id="gender" value={form.gender ?? ""} onChange={set("gender")} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="">Prefer not to say</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="departmentId">Department</Label>
                <select id="departmentId" required value={form.departmentId} onChange={set("departmentId")} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="">Select</option>
                  {departments.data?.items.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="designationId">Designation</Label>
                <select id="designationId" required value={form.designationId} onChange={set("designationId")} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="">Select</option>
                  {designations.data?.items.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="locationId">Location</Label>
                <select id="locationId" required value={form.locationId} onChange={set("locationId")} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="">Select</option>
                  {locations.data?.items.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="teamId">Team (optional)</Label>
                <select id="teamId" value={form.teamId} onChange={set("teamId")} disabled={!form.departmentId} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="">
                    {!form.departmentId
                      ? "Select a department first"
                      : teams.isLoading
                        ? "Loading teams..."
                        : teams.data?.items.length
                          ? "None"
                          : "No teams in this department"}
                  </option>
                  {teams.data?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="managerId">Reporting manager (optional)</Label>
              <select id="managerId" value={form.managerId} onChange={set("managerId")} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                <option value="">None</option>
                {managers.data?.items.map((m) => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.employeeCode})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="employmentType">Employment type</Label>
                <select id="employmentType" value={form.employmentType} onChange={set("employmentType")} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="FULL_TIME">Full-time</option>
                  <option value="PART_TIME">Part-time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERN">Intern</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="joinedAt">Joining date</Label>
                <Input id="joinedAt" type="date" required value={form.joinedAt} onChange={set("joinedAt")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="probationEndsAt">Probation ends (optional)</Label>
              <Input id="probationEndsAt" type="date" value={form.probationEndsAt} onChange={set("probationEndsAt")} />
            </div>

            {create.isError && <p className="text-sm text-red-600">{(create.error as Error).message}</p>}

            <Button type="submit" className="w-full" disabled={create.isPending}>
              {create.isPending ? "Saving..." : "Create employee"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}