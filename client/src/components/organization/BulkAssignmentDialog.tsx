"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useEmployeeDirectory } from "@/hooks/directory/useDirectory";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useDesignations } from "@/hooks/organization/useDesignations";
import { useLocations } from "@/hooks/organization/useLocations";
import { useTeams } from "@/hooks/organization/useTeams";
import { useBulkAssignEmployeeOrganization, useOrganizationUnits } from "@/hooks/organization/useOrganization";

export default function BulkAssignmentDialog({
  employeeIds,
  onSuccess,
}: {
  employeeIds: string[];
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [departmentId, setDepartmentId] = useState("");
  const [designationId, setDesignationId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [managerId, setManagerId] = useState("");
  const [secondaryManagerId, setSecondaryManagerId] = useState("");
  const [costCentreId, setCostCentreId] = useState("");
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [effectiveAt, setEffectiveAt] = useState("");
  const [reason, setReason] = useState("");
  const mutation = useBulkAssignEmployeeOrganization();
  const departments = useDepartments({ pageSize: 100 });
  const designations = useDesignations({ pageSize: 100 });
  const locations = useLocations({ pageSize: 100 });
  const teams = useTeams({ pageSize: 100, departmentId: departmentId || undefined });
  const people = useEmployeeDirectory({ pageSize: 100, status: "ACTIVE" });
  const costCentres = useOrganizationUnits("costCentres", { pageSize: 100 });
  const businessUnits = useOrganizationUnits("businessUnits", { pageSize: 100 });

  const hasChange = !!(departmentId || designationId || locationId || teamId || managerId || secondaryManagerId || costCentreId || businessUnitId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button disabled={!employeeIds.length} variant="outline">Assign {employeeIds.length} selected</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Bulk employee assignment</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const assignment = {
            departmentId: departmentId || undefined,
            designationId: designationId || undefined,
            locationId: locationId || undefined,
            teamId: teamId || undefined,
            managerId: managerId || undefined,
            secondaryManagerId: secondaryManagerId || undefined,
            costCentreId: costCentreId || undefined,
            businessUnitId: businessUnitId || undefined,
            effectiveAt: effectiveAt || undefined,
            reason: reason || undefined,
          };
          mutation.mutate(employeeIds.map((employeeId) => ({ employeeId, ...assignment })), {
            onSuccess: () => { setOpen(false); onSuccess(); },
          });
        }}>
          <p className="text-sm text-muted-foreground">Only selected fields change. Clearing is available on individual employee profiles.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Department" value={departmentId} onChange={(value) => { setDepartmentId(value); setTeamId(""); }}>
              <option value="">No change</option>{departments.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Field>
            <Field label="Designation" value={designationId} onChange={setDesignationId}>
              <option value="">No change</option>{designations.data?.items.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </Field>
            <Field label="Location" value={locationId} onChange={setLocationId}>
              <option value="">No change</option>{locations.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Field>
            <Field label="Team" value={teamId} onChange={setTeamId}>
              <option value="">No change</option>{teams.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Field>
            <Field label="Manager" value={managerId} onChange={setManagerId}>
              <option value="">No change</option>{people.data?.items.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}
            </Field>
            <Field label="Secondary manager" value={secondaryManagerId} onChange={setSecondaryManagerId}>
              <option value="">No change</option>{people.data?.items.filter((item) => item.id !== managerId).map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}
            </Field>
            <Field label="Cost centre" value={costCentreId} onChange={setCostCentreId}>
              <option value="">No change</option>{costCentres.data?.items.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
            </Field>
            <Field label="Business unit" value={businessUnitId} onChange={setBusinessUnitId}>
              <option value="">No change</option>{businessUnits.data?.items.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
            </Field>
          </div>
          <div className="space-y-2"><Label htmlFor="bulk-effective">Effective date</Label><Input id="bulk-effective" type="date" value={effectiveAt} onChange={(event) => setEffectiveAt(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="bulk-reason">Change reason</Label><Input id="bulk-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></div>
          {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
          <Button type="submit" className="w-full" disabled={!hasChange || mutation.isPending}>{mutation.isPending ? "Assigning..." : "Apply assignments"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value, onChange, children }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return <div className="space-y-2"><Label>{label}</Label><NativeSelect value={value} onChange={(event) => onChange(event.target.value)} className="w-full">{children}</NativeSelect></div>;
}
