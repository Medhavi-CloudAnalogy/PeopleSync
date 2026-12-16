"use client";

import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import StoredDocumentManager from "@/components/documents/StoredDocumentManager";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
    useDocumentBusinessUnits,
    useDocumentDepartments,
    type StoredDocumentTarget,
} from "@/hooks/documents/useDocuments";
import { useMyProfile } from "@/hooks/employees/useEmployees";
import { useMe } from "@/hooks/auth/useMe";
import { HR_ROLES } from "@/lib/roles";

type OrganizationScope = "COMPANY" | "DEPARTMENT" | "BUSINESS_UNIT";

export default function OrganizationDocumentsPage() {
    const [scope, setScope] = useState<OrganizationScope>("COMPANY");
    const [departmentId, setDepartmentId] = useState("");
    const [businessUnitId, setBusinessUnitId] = useState("");
    const { data: user } = useMe();
    const profile = useMyProfile();
    const canManage = !!user && HR_ROLES.includes(user.role);
    const departments = useDocumentDepartments(canManage && scope === "DEPARTMENT");
    const businessUnits = useDocumentBusinessUnits(canManage && scope === "BUSINESS_UNIT");

    let target: StoredDocumentTarget | undefined;
    if (scope === "COMPANY") {
        target = { scope };
    } else if (scope === "DEPARTMENT") {
        const selectedId = canManage ? departmentId : profile.data?.department.id;
        if (selectedId) target = { scope, departmentId: selectedId };
    } else {
        const selectedId = canManage ? businessUnitId : profile.data?.businessUnit?.id;
        if (selectedId) target = { scope, businessUnitId: selectedId };
    }

    const targetPending = !canManage && scope !== "COMPANY" && profile.isLoading;
    const targetMissing = !canManage && scope !== "COMPANY" && !profile.isLoading && !target;
    const choicesPending = canManage && (
        (scope === "DEPARTMENT" && departments.isLoading) ||
        (scope === "BUSINESS_UNIT" && businessUnits.isLoading)
    );
    const choices = scope === "DEPARTMENT" ? departments.data : businessUnits.data;
    const selectedChoice = scope === "DEPARTMENT" ? departmentId : businessUnitId;
    const hasChoices = !!choices?.length;
    const selectedChoiceMissing = canManage && scope !== "COMPANY" && (!selectedChoice || !hasChoices);

    return (
        <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <PageHeader
                title="Organization documents"
                description="Browse company, department, and business unit documents. Access follows your organization assignment."
            />

            <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1.5 text-sm font-medium">
                    Document scope
                    <NativeSelect
                        value={scope}
                        onChange={(event) => {
                            const value = event.currentTarget.value;
                            if (value === "COMPANY" || value === "DEPARTMENT" || value === "BUSINESS_UNIT") {
                                setScope(value);
                            }
                        }}
                        className="min-w-52"
                    >
                        <NativeSelectOption value="COMPANY">Company-wide</NativeSelectOption>
                        <NativeSelectOption value="DEPARTMENT">Department</NativeSelectOption>
                        <NativeSelectOption value="BUSINESS_UNIT">Business unit</NativeSelectOption>
                    </NativeSelect>
                </label>

                {canManage && scope === "DEPARTMENT" && (
                    <label className="grid gap-1.5 text-sm font-medium">
                        Department
                        <NativeSelect
                            value={departmentId}
                            onChange={(event) => setDepartmentId(event.currentTarget.value)}
                            className="min-w-52"
                            disabled={departments.isLoading || !departments.data?.length}
                        >
                            <NativeSelectOption value="">Choose a department</NativeSelectOption>
                            {departments.data?.map((department) => (
                                <NativeSelectOption key={department.id} value={department.id}>{department.name}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </label>
                )}
                {canManage && scope === "BUSINESS_UNIT" && (
                    <label className="grid gap-1.5 text-sm font-medium">
                        Business unit
                        <NativeSelect
                            value={businessUnitId}
                            onChange={(event) => setBusinessUnitId(event.currentTarget.value)}
                            className="min-w-52"
                            disabled={businessUnits.isLoading || !businessUnits.data?.length}
                        >
                            <NativeSelectOption value="">Choose a business unit</NativeSelectOption>
                            {businessUnits.data?.map((unit) => (
                                <NativeSelectOption key={unit.id} value={unit.id}>{unit.name}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </label>
                )}
            </div>

            {profile.isError && !canManage && scope !== "COMPANY" && (
                <p role="alert" className="text-sm text-destructive">Could not load your organization assignment.</p>
            )}
            {targetPending && <p className="text-sm text-muted-foreground">Loading your organization assignment…</p>}
            {targetMissing && !profile.isError && (
                <p className="text-sm text-muted-foreground">No matching organization assignment is on your profile.</p>
            )}
            {choicesPending && <p className="text-sm text-muted-foreground">Loading organization units…</p>}
            {canManage && scope === "DEPARTMENT" && departments.isError && (
                <p role="alert" className="text-sm text-destructive">Could not load departments.</p>
            )}
            {canManage && scope === "BUSINESS_UNIT" && businessUnits.isError && (
                <p role="alert" className="text-sm text-destructive">Could not load business units.</p>
            )}
            {canManage && scope !== "COMPANY" && !choicesPending && !hasChoices && (
                <p className="text-sm text-muted-foreground">No active units are available for this scope.</p>
            )}
            {target && !selectedChoiceMissing && (
                <StoredDocumentManager
                    key={JSON.stringify(target)}
                    target={target}
                    canManage={canManage}
                    title={scope === "COMPANY" ? "Company-wide documents" : scope === "DEPARTMENT" ? "Department documents" : "Business unit documents"}
                />
            )}
        </div>
    );
}
