"use client";

import {
    BriefcaseBusiness,
    Building2,
    CakeSlice,
    LogOut,
    MapPin,
    UserRound,
    Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Employee } from "@/hooks/employees/useEmployees";
import { useEmployeeOrganizationHistory } from "@/hooks/organization/useOrganization";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import type { OrganizationHistoryEntry } from "@/hooks/organization/useOrganization";
import { EditableAboutSections } from "./EditableAboutSections";
import {
    EducationRecords,
    EmptyProfileState,
    ExperienceRecords,
    FamilyRecords,
    formatDate,
    ProfileCard,
    ProfileField,
    SkillsList,
} from "./EmployeeProfileShared";

function ProfileSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-4">
            <h2 className="text-base font-semibold">{title}</h2>
            {children}
        </section>
    );
}

function AboutSummary({
    employee,
    editable,
    targetEmployeeId,
}: {
    employee: Employee;
    editable: boolean;
    targetEmployeeId?: string;
}) {
    const profile = employee.profileDetails;

    return (
        <div className="grid gap-4 lg:grid-cols-12">
            <Card className="gap-0 rounded-lg border border-border bg-card py-0 shadow-none ring-0 lg:col-span-7">
                <CardContent className="space-y-7 px-4 py-5 sm:px-6">
                    <EditableAboutSections
                        profile={profile}
                        editable={editable}
                        targetEmployeeId={targetEmployeeId}
                    />
                    <ProfileSection title="Education">
                        <EducationRecords records={profile.education} />
                    </ProfileSection>

                    <ProfileSection title="Primary details">
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                            <ProfileField label="First name" value={employee.firstName} />
                            <ProfileField label="Last name" value={employee.lastName} />
                            <ProfileField label="Gender" value={employee.gender ? `${employee.gender[0]}${employee.gender.slice(1).toLowerCase()}` : undefined} />
                            <ProfileField label="Date of birth" value={formatDate(employee.dateOfBirth)} />
                            <ProfileField label="Marital status" value={profile.maritalStatus} />
                            <ProfileField label="Blood group" value={profile.bloodGroup} />
                            <ProfileField label="Physically handicapped" value={profile.physicallyHandicapped === null ? undefined : profile.physicallyHandicapped ? "Yes" : "No"} />
                            <ProfileField label="Nationality" value={profile.nationality} />
                        </dl>
                    </ProfileSection>

                    <ProfileSection title="Emergency contact details">
                        {employee.emergencyContacts.length ? (
                            <div className="space-y-4">
                                {employee.emergencyContacts.map((contact) => (
                                    <dl key={contact.id} className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                                        <ProfileField label="Contact name" value={contact.name} />
                                        <ProfileField label="Contact number" value={contact.phone} />
                                        <ProfileField label="Relationship" value={contact.relationship} />
                                        <ProfileField label="Contact type" value={contact.isPrimary ? "Primary" : "Additional"} />
                                    </dl>
                                ))}
                            </div>
                        ) : <EmptyProfileState>No emergency contacts have been added.</EmptyProfileState>}
                    </ProfileSection>

                    <ProfileSection title="Contact details">
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                            <ProfileField label="Work email" value={employee.email} />
                            <ProfileField label="Personal email" value={employee.personalEmail} />
                            <ProfileField label="Mobile number" value={employee.phone} />
                            <ProfileField label="Work number" value={profile.workNumber} />
                            <ProfileField label="Residence number" value={profile.residenceNumber} />
                        </dl>
                    </ProfileSection>

                    <ProfileSection title="Addresses">
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                            <ProfileField label="Current address" value={profile.currentAddress} />
                            <ProfileField label="Permanent address" value={profile.permanentAddress} />
                        </dl>
                    </ProfileSection>

                    <ProfileSection title="Current skill set">
                        <SkillsList skills={profile.skills} />
                    </ProfileSection>

                    <ProfileSection title="Family details">
                        <FamilyRecords records={profile.familyMembers} />
                    </ProfileSection>

                    <ProfileSection title="Previous experience">
                        <ExperienceRecords
                            records={profile.previousExperience}
                            totalWorkExperienceBeforeJoining={profile.totalWorkExperienceBeforeJoining}
                        />
                    </ProfileSection>
                </CardContent>
            </Card>

            <aside className="space-y-4 lg:col-span-5">
                <ProfileCard title="Skills">
                    <div className="flex min-h-36 flex-col items-center justify-center gap-3 text-center">
                        <UserRound className="size-10 text-muted-foreground/60" aria-hidden="true" />
                        <div>
                            {profile.skills.length ? (
                                <SkillsList skills={profile.skills} />
                            ) : (
                                <>
                                    <p className="text-sm font-semibold">No skills added yet</p>
                                    <p className="mt-1 text-sm text-muted-foreground">Skills will appear here when added to the profile.</p>
                                </>
                            )}
                        </div>
                    </div>
                </ProfileCard>
            </aside>
        </div>
    );
}

const timelineIcons = {
    JOINED: BriefcaseBusiness,
    WORK_ANNIVERSARY: CakeSlice,
    DEPARTMENT_CHANGED: Building2,
    JOB_TITLE_CHANGED: BriefcaseBusiness,
    LOCATION_CHANGED: MapPin,
    TEAM_CHANGED: Users,
    REPORTING_MANAGER_CHANGED: Users,
    SECONDARY_MANAGER_CHANGED: Users,
    COST_CENTRE_CHANGED: Building2,
    BUSINESS_UNIT_CHANGED: Building2,
    EMPLOYMENT_ENDED: LogOut,
};

function TimelineEvent({ entry }: { entry: OrganizationHistoryEntry }) {
    const Icon = timelineIcons[entry.eventType];
    return (
        <li className="relative pb-7 pl-12 last:pb-0">
            <span className="absolute left-[1.15rem] top-0 h-full w-px bg-border last:hidden" aria-hidden="true" />
            <span className="absolute left-0 top-0 flex size-9 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="rounded-lg border border-border bg-muted/20 px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">{entry.title}</h3>
                    <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {entry.effectiveAt.slice(0, 4)}
                    </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(entry.effectiveAt)}</p>
                <p className="mt-2 text-sm">{entry.description}</p>
                {entry.reason && <p className="mt-2 text-xs text-muted-foreground">{entry.reason}</p>}
                {entry.changedBy !== "PeopleSync" && (
                    <p className="mt-2 text-xs text-muted-foreground">Updated by {entry.changedBy}</p>
                )}
            </div>
        </li>
    );
}

export function EmployeeTimeline({ employeeId }: { employeeId: string }) {
    const history = useEmployeeOrganizationHistory(employeeId);

    if (history.isLoading) return <ListSkeleton label="Loading employee timeline" rows={4} />;
    if (history.isError) {
        return (
            <div role="alert" className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">
                <p>Could not load the employee timeline.</p>
                <Button className="mt-3" variant="outline" size="sm" onClick={() => void history.refetch()}>Try again</Button>
            </div>
        );
    }
    if (!history.data?.length) return <EmptyProfileState>No timeline events have been recorded for this employee.</EmptyProfileState>;

    return (
        <ol>
            {history.data.map((entry) => <TimelineEvent key={entry.id} entry={entry} />)}
        </ol>
    );
}

export function AboutTab({
    employee,
    editable = false,
    targetEmployeeId,
}: {
    employee: Employee;
    editable?: boolean;
    targetEmployeeId?: string;
}) {
    return (
        <Tabs defaultValue="summary" className="gap-4">
            <TabsList aria-label="About sections" className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1">
                <TabsTrigger value="summary" className="shrink-0 rounded-md px-4 py-2 text-sm text-muted-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-medium data-[state=active]:text-foreground">Summary</TabsTrigger>
                <TabsTrigger value="timeline" className="shrink-0 rounded-md px-4 py-2 text-sm text-muted-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-medium data-[state=active]:text-foreground">Timeline</TabsTrigger>
                <TabsTrigger value="activity" className="shrink-0 rounded-md px-4 py-2 text-sm text-muted-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-medium data-[state=active]:text-foreground">Wall activity</TabsTrigger>
            </TabsList>
            <TabsContent value="summary">
                <AboutSummary
                    employee={employee}
                    editable={editable}
                    targetEmployeeId={targetEmployeeId}
                />
            </TabsContent>
            <TabsContent value="timeline">
                <ProfileCard title="Employee timeline">
                    <EmployeeTimeline employeeId={employee.id} />
                </ProfileCard>
            </TabsContent>
            <TabsContent value="activity">
                <ProfileCard title="Wall activity">
                    <EmptyProfileState>There is no employee activity feed available yet.</EmptyProfileState>
                </ProfileCard>
            </TabsContent>
        </Tabs>
    );
}
