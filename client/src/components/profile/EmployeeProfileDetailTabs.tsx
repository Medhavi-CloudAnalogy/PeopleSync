"use client";

import { Employee } from "@/hooks/employees/useEmployees";
import RoleGate from "@/components/auth/RoleGate";
import EmployeeProfileDetailsEditor, { EmployeeProfileSectionEditor } from "@/components/profile/EmployeeProfileDetailsEditor";
import { HR_ROLES } from "@/lib/roles";
import { EmergencyContactsSection, RoleSelect } from "./EmployeeProfileActions";
import { IdentityPayrollProfileSections } from "./IdentityPayrollProfileSections";
import {
    EducationRecords,
    EmptyProfileState,
    ExperienceRecords,
    FamilyRecords,
    formatDate,
    ProfileCard,
    ProfileField,
    ReportingManagerLink,
    SkillsList,
} from "./EmployeeProfileShared";

export function EmployeeProfileTab({
    employee,
    editable = false,
    updateForEmployee = false,
}: {
    employee: Employee;
    editable?: boolean;
    updateForEmployee?: boolean;
}) {
    const profile = employee.profileDetails;
    return (
        <div className="grid gap-4 xl:grid-cols-2">
            <ProfileCard
                title="Primary details"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="primary" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    <ProfileField label="First name" value={employee.firstName} />
                    <ProfileField label="Middle name" value={profile.middleName} />
                    <ProfileField label="Last name" value={employee.lastName} />
                    <ProfileField label="Display name" value={profile.displayName || `${employee.firstName} ${employee.lastName}`} />
                    <ProfileField label="Gender" value={employee.gender?.toLowerCase()} />
                    <ProfileField label="Date of birth" value={formatDate(employee.dateOfBirth)} />
                    <ProfileField label="Marital status" value={profile.maritalStatus} />
                    <ProfileField label="Blood group" value={profile.bloodGroup} />
                    <ProfileField label="Physically handicapped" value={profile.physicallyHandicapped === null ? undefined : profile.physicallyHandicapped ? "Yes" : "No"} />
                    <ProfileField label="Nationality" value={profile.nationality} />
                </dl>
            </ProfileCard>
            <EmergencyContactsSection employee={employee} editable={editable} />
            <ProfileCard
                title="Contact details"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="contact" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    <ProfileField label="Work email" value={employee.email} />
                    <ProfileField label="Personal email" value={employee.personalEmail} />
                    <ProfileField label="Mobile number" value={employee.phone} />
                    <ProfileField label="Work number" value={profile.workNumber} />
                    <ProfileField label="Residence number" value={profile.residenceNumber} />
                </dl>
            </ProfileCard>
            <ProfileCard
                title="Addresses"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="addresses" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    <ProfileField label="Current address" value={profile.currentAddress} />
                    <ProfileField label="Permanent address" value={profile.permanentAddress} />
                </dl>
            </ProfileCard>
            <ProfileCard title="Relations">
                <EmptyProfileState>No data available.</EmptyProfileState>
            </ProfileCard>
            <ProfileCard title="Experience">
                <EmptyProfileState>No data available.</EmptyProfileState>
            </ProfileCard>
            <ProfileCard
                title="Education"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="education" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <EducationRecords records={profile.education} />
            </ProfileCard>
            <ProfileCard
                title="Professional summary"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="summary" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{profile.professionalSummary || "A professional summary has not been added."}</p>
            </ProfileCard>
            <ProfileCard
                title="Current skill set"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="skills" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <SkillsList skills={profile.skills} />
            </ProfileCard>
            <ProfileCard
                title="Family details"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="family" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <FamilyRecords records={profile.familyMembers} />
            </ProfileCard>
            <ProfileCard
                title="Previous experience details"
                action={editable ? <EmployeeProfileSectionEditor employee={employee} section="experience" updateForEmployee={updateForEmployee} /> : undefined}
            >
                <ExperienceRecords
                    records={profile.previousExperience}
                    totalWorkExperienceBeforeJoining={profile.totalWorkExperienceBeforeJoining}
                />
            </ProfileCard>
            <IdentityPayrollProfileSections employee={employee} />
        </div>
    );
}

export function EmployeeJobTab({ employee, editable = false }: { employee: Employee; editable?: boolean }) {
    const job = employee.profileDetails.jobDetails;
    return (
        <div className="grid gap-4 xl:grid-cols-12">
            {editable && (
                <RoleGate allow={HR_ROLES}>
                    <div className="flex justify-end xl:col-span-12">
                        <EmployeeProfileDetailsEditor employee={employee} />
                    </div>
                </RoleGate>
            )}
            <div className="space-y-4 xl:col-span-8">
                <ProfileCard title="Job details">
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                        <ProfileField label="Employee number" value={employee.employeeCode} />
                        <ProfileField label="Date of joining" value={formatDate(employee.joinedAt)} />
                        <ProfileField label="Job title" value={employee.designation.title} />
                        <ProfileField label="Secondary job title" value={job.secondaryJobTitle} />
                        <ProfileField label="Employment type" value={employee.employmentType?.replaceAll("_", " ").toLowerCase()} />
                        <ProfileField label="Department" value={employee.department.name} />
                        <ProfileField label="Team" value={employee.team?.name} />
                        <ProfileField label="Employment status" value={employee.status.replaceAll("_", " ").toLowerCase()} />
                        <ProfileField label="Probation ends" value={formatDate(employee.probationEndsAt)} />
                        <ProfileField label="Worker type" value={job.workerType} />
                        <ProfileField label="Time type" value={job.timeType} />
                        <ProfileField label="Contract status" value={job.contractStatus} />
                        <ProfileField label="Access role" value={<RoleGate allow={["SUPER_ADMIN", "ADMIN"]}><RoleSelect employee={employee} /></RoleGate>} />
                    </dl>
                </ProfileCard>
                <ProfileCard title="Employee time">
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                        <ProfileField label="Work location" value={employee.location.name} />
                        <ProfileField label="Shift" value={job.shift} />
                        <ProfileField label="Weekly off policy" value={job.weeklyOffPolicy} />
                        <ProfileField label="Leave plan" value={job.leavePlan} />
                        <ProfileField label="Holiday calendar" value={job.holidayCalendar} />
                        <ProfileField label="Attendance number" value={job.attendanceNumber} />
                        <ProfileField label="Payroll time source" value={job.payrollTimeSource} />
                        <ProfileField label="Attendance time tracking policy" value={job.attendanceTimeTrackingPolicy} />
                        <ProfileField label="Attendance penalization policy" value={job.attendancePenalizationPolicy} />
                        <ProfileField label="Shift weekly off rule" value={job.shiftWeeklyOffRule} />
                        <ProfileField label="Shift allowance policy" value={job.shiftAllowancePolicy} />
                        <ProfileField label="Overtime" value={job.overtime} />
                    </dl>
                </ProfileCard>
                <ProfileCard title="Other">
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                        <ProfileField label="Cost centre" value={employee.costCentre?.name} />
                        <ProfileField label="Business unit" value={employee.businessUnit?.name} />
                        <ProfileField label="Notice period" value={job.noticePeriod} />
                        <ProfileField label="Pay band" value={job.payBand} />
                        <ProfileField label="Pay grade" value={job.payGrade} />
                        <ProfileField label="Expense policy" value={job.expensePolicy} />
                        <ProfileField label="Timesheet policy" value={job.timesheetPolicy} />
                        <ProfileField label="Loan policy" value={job.loanPolicy} />
                        <ProfileField label="Air ticket policy" value={job.airTicketPolicy} />
                        <ProfileField label="Band" value={job.band} />
                        <ProfileField label="Grade" value={job.grade} />
                        <ProfileField label="Hiring type" value={job.hiringType} />
                        <ProfileField label="Joining entity" value={job.joiningEntity} />
                    </dl>
                </ProfileCard>
            </div>
            <aside className="xl:col-span-4">
                <ProfileCard title="Organization">
                    <dl className="grid grid-cols-1 gap-4">
                        <ProfileField label="Business unit" value={employee.businessUnit?.name} />
                        <ProfileField label="Department" value={employee.department.name} />
                        <ProfileField label="Location" value={employee.location.name} />
                        <ProfileField label="Cost centre" value={employee.costCentre?.name} />
                        <ProfileField
                            label="Reports to"
                            value={employee.manager ? <ReportingManagerLink manager={employee.manager} /> : undefined}
                        />
                        <ProfileField
                            label="Second level manager"
                            value={employee.secondLevelManager
                                ? <ReportingManagerLink manager={employee.secondLevelManager} />
                                : undefined}
                        />
                    </dl>
                </ProfileCard>
            </aside>
        </div>
    );
}
