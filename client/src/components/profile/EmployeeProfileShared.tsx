"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Link from "next/link";
import { formatUserDate } from "@/lib/user-preferences";
import type {
    EmployeeListItem,
    EmployeeEducation,
    EmployeeExperience,
    EmployeeFamilyMember,
} from "@/hooks/employees/useEmployees";

export function ProfileCard({
    title,
    children,
    className = "",
    action,
}: {
    title: string;
    children: React.ReactNode;
    className?: string;
    action?: React.ReactNode;
}) {
    return (
        <Card className={`gap-0 rounded-lg border border-border bg-card py-0 shadow-none ring-0 ${className}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-4 py-3">
                <CardTitle className="text-sm font-semibold">{title}</CardTitle>
                {action}
            </CardHeader>
            <CardContent className="px-4 py-4">{children}</CardContent>
        </Card>
    );
}

export function ProfileField({ label, value }: { label: string; value?: React.ReactNode }) {
    const empty = value === null || value === undefined || value === "";
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium">
                {empty ? <span className="font-normal text-muted-foreground">Not on file</span> : value}
            </dd>
        </div>
    );
}

export function ReportingManagerLink({
    manager,
    showAvatar = false,
}: {
    manager: NonNullable<EmployeeListItem["manager"]> | null;
    showAvatar?: boolean;
}) {
    if (!manager) return null;
    const name = `${manager.firstName} ${manager.lastName}`;

    return (
        <Link
            href={`/employees/${manager.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-0 items-center gap-2 text-primary hover:underline"
        >
            {showAvatar && (
                <Avatar aria-hidden="true">
                    <AvatarFallback className="text-xs font-semibold">
                        {manager.firstName.slice(0, 1)}{manager.lastName.slice(0, 1)}
                    </AvatarFallback>
                </Avatar>
            )}
            <span className="truncate">{name}</span>
        </Link>
    );
}

export function formatDate(value: string | null) {
    if (!value) return undefined;
    return formatUserDate(value.slice(0, 10));
}

export function EmptyProfileState({ children }: { children: React.ReactNode }) {
    return <p className="rounded-md border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">{children}</p>;
}

export function EducationRecords({ records }: { records: EmployeeEducation[] }) {
    if (!records.length) return <EmptyProfileState>Education details have not been added to this profile.</EmptyProfileState>;
    return (
        <div className="space-y-5">
            {records.map((record, index) => (
                <section key={`${record.qualification}-${record.institution}-${index}`} className="space-y-3">
                    <h3 className="text-sm font-semibold">{record.qualification}</h3>
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                        <ProfileField label="Branch / specialization" value={record.branch} />
                        <ProfileField label="Degree" value={record.degree} />
                        <ProfileField label="Grade / percentage" value={record.grade} />
                        <ProfileField label="Location" value={record.location} />
                        <ProfileField label="Institution" value={record.institution} />
                        <ProfileField label="Year of joining" value={record.startedAt} />
                        <ProfileField label="Year of completion" value={record.completedAt} />
                    </dl>
                </section>
            ))}
        </div>
    );
}

export function FamilyRecords({ records }: { records: EmployeeFamilyMember[] }) {
    if (!records.length) return <EmptyProfileState>Family details have not been added to this profile.</EmptyProfileState>;
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {records.map((member, index) => (
                <dl key={`${member.relation}-${member.name}-${index}`} className="grid gap-3">
                    <ProfileField label={`${member.relation}'s name`} value={member.name} />
                    <ProfileField label="Date of birth" value={formatDate(member.dateOfBirth)} />
                    <ProfileField label="Contact number" value={member.contactNumber} />
                </dl>
            ))}
        </div>
    );
}

export function ExperienceRecords({
    records,
    totalWorkExperienceBeforeJoining,
}: {
    records: EmployeeExperience[];
    totalWorkExperienceBeforeJoining: string | null;
}) {
    const formatPeriod = (experience: EmployeeExperience | undefined) => {
        if (!experience) return "NA";
        const start = formatDate(experience.startDate);
        const end = formatDate(experience.endDate);
        return start || end
            ? `${start ?? "NA"} - ${end ?? "NA"}`
            : experience.totalTenure || "NA";
    };
    const fields = [
        { label: "Company name 1", value: records[0]?.companyName },
        { label: "Company 1 job title", value: records[0]?.jobTitle },
        { label: "Company 1 total working tenure (start date - end date)", value: formatPeriod(records[0]) },
        { label: "Company name 2", value: records[1]?.companyName },
        { label: "Company 2 job title", value: records[1]?.jobTitle },
        { label: "Company 2 total working experience (start date - end date)", value: formatPeriod(records[1]) },
        { label: "Company name 3", value: records[2]?.companyName },
        { label: "Company 3 total working experience (start date - end date)", value: formatPeriod(records[2]) },
        { label: "Company 3 job title", value: records[2]?.jobTitle },
        { label: "Company name 4", value: records[3]?.companyName },
        { label: "Company 4 job title", value: records[3]?.jobTitle },
        { label: "Company 4 total working experience (start date - end date)", value: formatPeriod(records[3]) },
        { label: "Company name 5", value: records[4]?.companyName },
        { label: "Company 5 job title", value: records[4]?.jobTitle },
        { label: "Company 5 working experience (start date - end date)", value: formatPeriod(records[4]) },
        ...records.slice(5).flatMap((experience, index) => {
            const companyNumber = index + 6;
            return [
                { label: `Company name ${companyNumber}`, value: experience.companyName },
                { label: `Company ${companyNumber} job title`, value: experience.jobTitle },
                { label: `Company ${companyNumber} working experience (start date - end date)`, value: formatPeriod(experience) },
            ];
        }),
        {
            label: "Total work experience before joining Cloud Analogy",
            value: totalWorkExperienceBeforeJoining,
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">
            {fields.map((field) => (
                <ProfileField key={field.label} label={field.label} value={field.value || "NA"} />
            ))}
        </div>
    );
}

export function SkillsList({ skills }: { skills: string[] }) {
    if (!skills.length) return <EmptyProfileState>Skills have not been added to this profile.</EmptyProfileState>;
    return <div className="flex flex-wrap gap-2">{skills.map((skill) => <Badge key={skill} variant="secondary">{skill}</Badge>)}</div>;
}

