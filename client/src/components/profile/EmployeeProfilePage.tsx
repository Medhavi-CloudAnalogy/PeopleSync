"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { BriefcaseBusiness, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PageHeader from "@/components/common/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RoleGate from "@/components/auth/RoleGate";
import { HR_ROLES } from "@/lib/roles";
import { Employee, useEmployee, useMyProfile } from "@/hooks/employees/useEmployees";
import { useMe } from "@/hooks/auth/useMe";
import EditEmployeeForm from "@/components/profile/EditEmployeeForm";
import { ExitEmployeeDialog } from "./EmployeeProfileActions";
import { AboutTab } from "./EmployeeProfileAboutTab";
import { EmployeeJobTab, EmployeeProfileTab } from "./EmployeeProfileDetailTabs";
import {
    EmployeeAssetsTab,
    EmployeeDocumentsTab,
} from "./EmployeeProfileResourceTabs";
import { EmptyProfileState, ProfileCard, ProfileField, ReportingManagerLink } from "./EmployeeProfileShared";
import { MyProfileSections, type MyProfileSection } from "./MyProfileSections";
import { ProfileAttendanceStatus } from "./ProfileAttendanceStatus";
import { ProfilePhotoControls } from "./ProfilePhotoControls";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";

export default function EmployeeProfilePage({ section }: { section?: MyProfileSection }) {
    if (section) return <MyProfilePage section={section} />;
    return <EmployeeDetailPage />;
}

function MyProfilePage({ section }: { section: MyProfileSection }) {
    const query = useMyProfile();
    return <EmployeeProfileContent section={section} isMyProfile {...query} />;
}

function EmployeeDetailPage() {
    const { id } = useParams<{ id: string }>();
    const query = useEmployee(id);
    const { data: user } = useMe();
    const canManage = !!user && HR_ROLES.includes(user.role);
    return <EmployeeProfileContent isMyProfile={false} canManage={canManage} {...query} />;
}

type EmployeeProfileContentProps = {
    data: Employee | null | undefined;
    isLoading: boolean;
    isError: boolean;
    error?: Error | null;
    refetch: () => Promise<unknown>;
    isMyProfile: boolean;
    canManage?: boolean;
    section?: MyProfileSection;
};

function EmployeeProfileContent({
    data: employee,
    isLoading,
    isError,
    error,
    refetch,
    isMyProfile,
    canManage = false,
    section,
}: EmployeeProfileContentProps) {
    const [editing, setEditing] = useState(false);

    if (isLoading) return <ListSkeleton label={isMyProfile ? "Loading profile" : "Loading employee"} rows={5} className="m-4 sm:m-8" />;
    if (isError) {
        return (
            <div role="alert" className="m-4 rounded-lg border border-destructive/40 p-4 text-sm sm:m-8">
                <p className="text-destructive">{isMyProfile ? "Could not load your profile." : "Could not load this employee profile."}</p>
                {error?.message && <p className="mt-2 text-muted-foreground">{error.message}</p>}
                <Button className="mt-3" variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>
            </div>
        );
    }
    if (!employee && isMyProfile) {
        return <p role="alert" className="m-4 rounded-lg border border-border p-4 text-sm text-muted-foreground sm:m-8">Your account is not linked to an employee profile.</p>;
    }
    if (!employee) return <p role="alert" className="m-4 border-l-2 border-border py-3 pl-4 text-sm text-muted-foreground sm:m-8">Employee not found.</p>;

    if (editing) {
        return (
            <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <PageHeader title={`Edit ${employee.firstName} ${employee.lastName}`} description="Update this employee's organization and contact details." />
                <section className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
                    <EditEmployeeForm employee={employee} onDone={() => setEditing(false)} />
                </section>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
            <EmployeeProfileHeader
                employee={employee}
                isMyProfile={isMyProfile}
                onEdit={() => setEditing(true)}
            />

            {isMyProfile ? (
                <MyProfileSections employee={employee} section={section ?? "about"} />
            ) : (
                <Tabs defaultValue="about" className="gap-4">
                    <TabsList aria-label="Employee profile pages" className="h-auto w-full justify-start gap-5 overflow-x-auto rounded-lg border border-border bg-card px-3 py-0">
                        <TabsTrigger value="about" className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground">About</TabsTrigger>
                        <TabsTrigger value="performance" className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground">Performance</TabsTrigger>
                        {canManage && (
                            <>
                                <TabsTrigger value="profile" className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground">Profile</TabsTrigger>
                                <TabsTrigger value="job" className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground">Job</TabsTrigger>
                                <TabsTrigger value="documents" className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground">Documents</TabsTrigger>
                                <TabsTrigger value="assets" className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground">Assets</TabsTrigger>
                            </>
                        )}
                    </TabsList>
                    <TabsContent value="about">
                        <AboutTab
                            employee={employee}
                            editable={canManage}
                            targetEmployeeId={canManage ? employee.id : undefined}
                        />
                    </TabsContent>
                    <TabsContent value="performance">
                        <ProfileCard title="Performance">
                            <EmptyProfileState>Performance details are not available yet.</EmptyProfileState>
                        </ProfileCard>
                    </TabsContent>
                    {canManage && (
                        <>
                            <TabsContent value="profile">
                                <EmployeeProfileTab employee={employee} editable updateForEmployee />
                            </TabsContent>
                            <TabsContent value="job"><EmployeeJobTab employee={employee} editable={canManage} /></TabsContent>
                            <TabsContent value="documents">
                                <EmployeeDocumentsTab employeeId={employee.id} canManage={canManage} />
                            </TabsContent>
                            <TabsContent value="assets"><EmployeeAssetsTab /></TabsContent>
                        </>
                    )}
                </Tabs>
            )}
        </div>
    );
}

function EmployeeProfileHeader({
    employee,
    isMyProfile,
    onEdit,
}: {
    employee: Employee;
    isMyProfile: boolean;
    onEdit: () => void;
}) {
    const initials = `${employee.firstName.slice(0, 1)}${employee.lastName.slice(0, 1)}`;
    const avatar = (
        <Avatar className="size-24 border-4 border-card shadow-sm sm:size-36" aria-hidden="true">
            {employee.profilePhotoUrl && <AvatarImage src={employee.profilePhotoUrl} alt="" referrerPolicy="no-referrer" />}
            <AvatarFallback className="bg-primary/20 text-2xl font-semibold text-foreground sm:text-4xl">
                {initials}
            </AvatarFallback>
        </Avatar>
    );

    return (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="relative flex min-h-36 items-center gap-4 overflow-hidden bg-gradient-to-r from-primary/20 via-primary/10 to-accent/20 px-5 py-5 sm:min-h-44 sm:gap-6 sm:px-8">
                <div className="pointer-events-none absolute -right-10 -top-32 size-80 rounded-full border border-primary/20" />
                <div className="pointer-events-none absolute -right-1 -top-24 size-64 rounded-full border border-primary/20" />
                <div className="pointer-events-none absolute right-20 -top-16 size-48 rounded-full border border-primary/20" />
                {isMyProfile ? (
                    <ProfilePhotoControls
                        employeeId={employee.id}
                        hasPhoto={employee.hasOwnProfilePhoto}
                        photoUrl={employee.profilePhotoUrl}
                        initials={initials}
                    >
                        {avatar}
                    </ProfilePhotoControls>
                ) : avatar}
                <div className="relative min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="truncate text-xl font-semibold sm:text-2xl">{employee.firstName} {employee.lastName}</h1>
                        <ProfileAttendanceStatus employeeId={employee.id} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{employee.designation.title}{employee.team ? ` · ${employee.team.name}` : ""}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{employee.employeeCode}</p>
                </div>
                {!isMyProfile && (
                    <RoleGate allow={HR_ROLES}>
                        <div className="relative flex shrink-0 flex-col gap-2 sm:flex-row">
                            {employee.status !== "EXITED" && <Button variant="outline" size="sm" onClick={onEdit}>Edit profile</Button>}
                            {employee.status !== "EXITED" && <ExitEmployeeDialog id={employee.id} />}
                        </div>
                    </RoleGate>
                )}
            </div>
            <div className="grid gap-3 border-t border-border px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
                <p className="flex min-w-0 items-center gap-2 text-sm">
                    <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate text-primary">{employee.email}</span>
                </p>
                <p className="flex min-w-0 items-center gap-2 text-sm">
                    <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{employee.phone ?? "Phone not available"}</span>
                </p>
                <p className="flex min-w-0 items-center gap-2 text-sm">
                    <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{employee.location.name}</span>
                </p>
                <p className="flex min-w-0 items-center gap-2 text-sm">
                    <BriefcaseBusiness className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{employee.employeeCode}</span>
                </p>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-border px-4 py-4 sm:grid-cols-4 sm:px-6">
                <ProfileField label="Business unit" value={employee.businessUnit?.name} />
                <ProfileField label="Department" value={employee.department.name} />
                <ProfileField label="Sub-department" value={employee.team?.name} />
                <ProfileField
                    label="Reporting manager"
                    value={employee.manager ? <ReportingManagerLink manager={employee.manager} showAvatar /> : undefined}
                />
            </div>
        </section>
    );
}
