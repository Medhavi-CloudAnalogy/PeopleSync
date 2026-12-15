"use client";

import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateEmployee, useUpdateEmployeeProfile, useUpdateMyProfile } from "@/hooks/employees/useEmployees";
import type {
  Employee,
  EmployeeEducation,
  EmployeeExperience,
  EmployeeFamilyMember,
  EmployeeJobProfileDetails,
  UpdateMyProfileInput,
} from "@/hooks/employees/useEmployees";

const JOB_FIELDS: [keyof EmployeeJobProfileDetails, string][] = [
  ["secondaryJobTitle", "Secondary job title"],
  ["workerType", "Worker type"],
  ["timeType", "Time type"],
  ["contractStatus", "Contract status"],
  ["noticePeriod", "Notice period"],
  ["shift", "Shift"],
  ["weeklyOffPolicy", "Weekly off policy"],
  ["leavePlan", "Leave plan"],
  ["holidayCalendar", "Holiday calendar"],
  ["attendanceNumber", "Attendance number"],
  ["payrollTimeSource", "Payroll time source"],
  ["attendanceTimeTrackingPolicy", "Attendance time tracking policy"],
  ["attendancePenalizationPolicy", "Attendance penalization policy"],
  ["shiftWeeklyOffRule", "Shift weekly off rule"],
  ["shiftAllowancePolicy", "Shift allowance policy"],
  ["overtime", "Overtime"],
  ["payBand", "Pay band"],
  ["payGrade", "Pay grade"],
  ["expensePolicy", "Expense policy"],
  ["timesheetPolicy", "Timesheet policy"],
  ["loanPolicy", "Loan policy"],
  ["airTicketPolicy", "Air ticket policy"],
  ["band", "Band"],
  ["grade", "Grade"],
  ["hiringType", "Hiring type"],
  ["joiningEntity", "Joining entity"],
];

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  disabled = false,
  locked = false,
}: {
  label: string;
  value: string | null;
  onChange?: (value: string) => void;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  locked?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        <span>{label}{required && <span className="ml-1 text-destructive">*</span>}</span>
        {locked && <LockKeyhole className="size-3.5" aria-label="Not editable" />}
      </span>
      <Input required={required} disabled={disabled} type={type} value={value ?? ""} onChange={(event) => onChange?.(event.target.value)} />
    </label>
  );
}

export function EducationEditor({
  records,
  onChange,
}: {
  records: EmployeeEducation[];
  onChange: (records: EmployeeEducation[]) => void;
}) {
  const patch = (index: number, values: Partial<EmployeeEducation>) =>
    onChange(records.map((record, current) => current === index ? { ...record, ...values } : record));

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Education</h3>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...records, {
          qualification: "", branch: null, degree: null, grade: null, institution: null, location: null, startedAt: null, completedAt: null,
        }])}>Add education</Button>
      </div>
      {records.map((record, index) => (
        <fieldset key={index} className="space-y-3 rounded-md border border-border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Qualification" value={record.qualification} onChange={(value) => patch(index, { qualification: value })} />
            <TextField label="Branch / specialization" value={record.branch} onChange={(value) => patch(index, { branch: value })} />
            <TextField label="Degree" value={record.degree} onChange={(value) => patch(index, { degree: value })} />
            <TextField label="Grade / percentage" value={record.grade} onChange={(value) => patch(index, { grade: value })} />
            <TextField label="Institution" value={record.institution} onChange={(value) => patch(index, { institution: value })} />
            <TextField label="Location" value={record.location} onChange={(value) => patch(index, { location: value })} />
            <TextField label="Year of joining" value={record.startedAt} onChange={(value) => patch(index, { startedAt: value })} />
            <TextField label="Year of completion" value={record.completedAt} onChange={(value) => patch(index, { completedAt: value })} />
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(records.filter((_, current) => current !== index))}>Remove education</Button>
        </fieldset>
      ))}
    </section>
  );
}

export function FamilyEditor({
  records,
  onChange,
}: {
  records: EmployeeFamilyMember[];
  onChange: (records: EmployeeFamilyMember[]) => void;
}) {
  const patch = (index: number, values: Partial<EmployeeFamilyMember>) =>
    onChange(records.map((record, current) => current === index ? { ...record, ...values } : record));

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Family members</h3>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...records, {
          name: "", relation: "", dateOfBirth: null, contactNumber: null,
        }])}>Add family member</Button>
      </div>
      {records.map((record, index) => (
        <fieldset key={index} className="space-y-3 rounded-md border border-border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Name" value={record.name} onChange={(value) => patch(index, { name: value })} />
            <TextField label="Relationship" value={record.relation} onChange={(value) => patch(index, { relation: value })} />
            <TextField label="Date of birth" type="date" value={record.dateOfBirth} onChange={(value) => patch(index, { dateOfBirth: value })} />
            <TextField label="Contact number" value={record.contactNumber} onChange={(value) => patch(index, { contactNumber: value })} />
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(records.filter((_, current) => current !== index))}>Remove family member</Button>
        </fieldset>
      ))}
    </section>
  );
}

export function ExperienceEditor({
  records,
  onChange,
  totalWorkExperienceBeforeJoining,
  onTotalWorkExperienceChange,
}: {
  records: EmployeeExperience[];
  onChange: (records: EmployeeExperience[]) => void;
  totalWorkExperienceBeforeJoining: string | null;
  onTotalWorkExperienceChange: (value: string | null) => void;
}) {
  const rowCount = Math.max(5, records.length);
  const patch = (index: number, values: Partial<EmployeeExperience>) => {
    const next = Array.from({ length: Math.max(records.length, index + 1) }, (_, current) =>
      records[current] ?? { companyName: "", jobTitle: null, startDate: null, endDate: null, totalTenure: null },
    );
    next[index] = { ...next[index], ...values };
    onChange(next);
  };

  return (
    <section className="space-y-3">
      <TextField
        label="Total work experience before joining Cloud Analogy"
        value={totalWorkExperienceBeforeJoining}
        onChange={(value) => onTotalWorkExperienceChange(value || null)}
      />
      <h3 className="text-sm font-semibold">Previous experience</h3>
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <caption className="sr-only">Edit previous experience</caption>
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">#</th>
              <th scope="col" className="px-3 py-2 font-medium">Company name</th>
              <th scope="col" className="px-3 py-2 font-medium">Job title</th>
              <th scope="col" className="px-3 py-2 font-medium">Start date</th>
              <th scope="col" className="px-3 py-2 font-medium">End date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {Array.from({ length: rowCount }, (_, index) => {
              const record = records[index] ?? {
                companyName: "",
                jobTitle: null,
                startDate: null,
                endDate: null,
                totalTenure: null,
              };
              return (
                <tr key={index}>
                  <td className="px-3 py-2 text-muted-foreground">{index + 1}</td>
                  <td className="px-3 py-2">
                    <TextField label={`Company name ${index + 1}`} value={record.companyName} onChange={(value) => patch(index, { companyName: value })} />
                  </td>
                  <td className="px-3 py-2">
                    <TextField label={`Company ${index + 1} job title`} value={record.jobTitle} onChange={(value) => patch(index, { jobTitle: value || null })} />
                  </td>
                  <td className="px-3 py-2">
                    <TextField label={`Company ${index + 1} start date`} value={record.startDate} onChange={(value) => patch(index, { startDate: value || null })} />
                  </td>
                  <td className="px-3 py-2">
                    <TextField label={`Company ${index + 1} end date`} value={record.endDate} onChange={(value) => patch(index, { endDate: value || null })} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function EmployeeProfileDetailsEditor({ employee }: { employee: Employee }) {
  const [open, setOpen] = useState(false);
  const [jobDetails, setJobDetails] = useState(employee.profileDetails.jobDetails);
  const update = useUpdateEmployee(employee.id);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    update.mutate({ jobDetails }, { onSuccess: () => setOpen(false) });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        update.reset();
        if (value) setJobDetails(employee.profileDetails.jobDetails);
      }}
    >
      <DialogTrigger asChild><Button variant="outline" size="sm">Edit job details</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader className="-mx-4 -mt-4 border-b border-border px-6 py-4">
          <DialogTitle>Edit job details</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Job details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {JOB_FIELDS.map(([key, label]) => (
                <TextField key={key} label={label} value={jobDetails[key]} onChange={(value) => setJobDetails((current) => ({ ...current, [key]: value || null }))} />
              ))}
            </div>
          </section>

          {update.isError && <p role="alert" className="text-sm text-destructive">{update.error instanceof Error ? update.error.message : "Could not update job details."}</p>}
          <div className="-mx-4 -mb-4 flex justify-end gap-2 border-t border-border bg-background p-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={update.isPending}>Cancel</Button>
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Saving..." : "Update"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export type EmployeeProfileEditSection =
  | "primary"
  | "contact"
  | "addresses"
  | "education"
  | "summary"
  | "skills"
  | "family"
  | "experience";

const SECTION_TITLES: Record<EmployeeProfileEditSection, string> = {
  primary: "Primary details",
  contact: "Contact details",
  addresses: "Addresses",
  education: "Education",
  summary: "Professional summary",
  skills: "Current skill set",
  family: "Family details",
  experience: "Previous experience details",
};

function TextareaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Textarea value={value ?? ""} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | null;
  options: string[];
  onChange: (value: string | null) => void;
}) {
  const choices = [...new Set([value, ...options].filter((option): option is string => !!option))];

  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <NativeSelect
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        className="w-full"
      >
        <option value="">Not specified</option>
        {choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
      </NativeSelect>
    </label>
  );
}

export function EmployeeProfileSectionEditor({
  employee,
  section,
  updateForEmployee = false,
}: {
  employee: Employee;
  section: EmployeeProfileEditSection;
  updateForEmployee?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(employee.profileDetails);
  const [gender, setGender] = useState<Exclude<Employee["gender"], null> | "">(employee.gender ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(employee.dateOfBirth?.slice(0, 10) ?? "");
  const [phone, setPhone] = useState(employee.phone ?? "");
  const [personalEmail, setPersonalEmail] = useState(employee.personalEmail ?? "");
  const [education, setEducation] = useState(employee.profileDetails.education);
  const [familyMembers, setFamilyMembers] = useState(employee.profileDetails.familyMembers);
  const [previousExperience, setPreviousExperience] = useState(employee.profileDetails.previousExperience);
  const [totalWorkExperienceBeforeJoining, setTotalWorkExperienceBeforeJoining] = useState(
    employee.profileDetails.totalWorkExperienceBeforeJoining,
  );
  const [skills, setSkills] = useState(employee.profileDetails.skills.join("\n"));
  const updateMyProfile = useUpdateMyProfile();
  const updateEmployeeProfile = useUpdateEmployeeProfile(employee.id);
  const update = updateForEmployee ? updateEmployeeProfile : updateMyProfile;

  function resetDraft() {
    setProfile(employee.profileDetails);
    setGender(employee.gender ?? "");
    setDateOfBirth(employee.dateOfBirth?.slice(0, 10) ?? "");
    setPhone(employee.phone ?? "");
    setPersonalEmail(employee.personalEmail ?? "");
    setEducation(employee.profileDetails.education);
    setFamilyMembers(employee.profileDetails.familyMembers);
    setPreviousExperience(employee.profileDetails.previousExperience);
    setTotalWorkExperienceBeforeJoining(employee.profileDetails.totalWorkExperienceBeforeJoining);
    setSkills(employee.profileDetails.skills.join("\n"));
  }

  function handleOpenChange(value: boolean) {
    setOpen(value);
    update.reset();
    if (value) resetDraft();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    let input: UpdateMyProfileInput;

    switch (section) {
      case "primary":
        input = {
          middleName: profile.middleName,
          displayName: profile.displayName,
          gender: gender || null,
          dateOfBirth: dateOfBirth || null,
          maritalStatus: profile.maritalStatus,
          bloodGroup: profile.bloodGroup,
          physicallyHandicapped: profile.physicallyHandicapped,
          nationality: profile.nationality,
        };
        break;
      case "contact":
        input = {
          phone: phone.trim() || null,
          personalEmail: personalEmail.trim() || null,
          workNumber: profile.workNumber,
          residenceNumber: profile.residenceNumber,
        };
        break;
      case "addresses":
        input = {
          currentAddress: profile.currentAddress,
          permanentAddress: profile.permanentAddress,
        };
        break;
      case "education":
        input = { education: education.filter((record) => record.qualification.trim()) };
        break;
      case "summary":
        input = { professionalSummary: profile.professionalSummary };
        break;
      case "skills":
        input = { skills: skills.split(/\r?\n/).map((skill) => skill.trim()).filter(Boolean) };
        break;
      case "family":
        input = {
          familyMembers: familyMembers
            .filter((member) => member.name.trim() && member.relation.trim())
            .map((member) => ({
              ...member,
              dateOfBirth: member.dateOfBirth || null,
              contactNumber: member.contactNumber || null,
            })),
        };
        break;
      case "experience":
        input = {
          totalWorkExperienceBeforeJoining,
          previousExperience: previousExperience
            .filter((record) => record.companyName.trim())
            .map((record) => ({
              ...record,
              jobTitle: record.jobTitle || null,
              startDate: record.startDate || null,
              endDate: record.endDate || null,
              totalTenure: record.totalTenure || null,
            })),
        };
        break;
    }

    update.mutate(input, { onSuccess: () => setOpen(false) });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Edit ${SECTION_TITLES[section]}`}
          className="text-primary"
        >
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader className="-mx-4 -mt-4 border-b border-border px-6 py-4">
          <DialogTitle>{SECTION_TITLES[section]}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          {section === "primary" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="First name" value={employee.firstName} disabled locked required />
              <TextField label="Middle name" value={profile.middleName} disabled locked />
              <TextField label="Last name" value={employee.lastName} disabled locked />
              <TextField label="Display name" value={profile.displayName || `${employee.firstName} ${employee.lastName}`} disabled locked required />
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">Gender<span className="ml-1 text-destructive">*</span></span>
                <NativeSelect
                  required
                  value={gender}
                  onChange={(event) => {
                    const value = event.target.value;
                    setGender(value === "MALE" || value === "FEMALE" || value === "OTHER" ? value : "");
                  }}
                  className="w-full"
                >
                  <option value="">Not specified</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </NativeSelect>
              </label>
              <TextField label="Date of birth" type="date" value={dateOfBirth} onChange={setDateOfBirth} required />
              <SelectField
                label="Marital status"
                value={profile.maritalStatus}
                options={["Single", "Married", "Divorced", "Widowed"]}
                onChange={(value) => setProfile((current) => ({ ...current, maritalStatus: value }))}
              />
              <SelectField
                label="Blood group"
                value={profile.bloodGroup}
                options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]}
                onChange={(value) => setProfile((current) => ({ ...current, bloodGroup: value }))}
              />
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">Physically handicapped<span className="ml-1 text-destructive">*</span></span>
                <NativeSelect
                  required
                  value={profile.physicallyHandicapped === null ? "" : profile.physicallyHandicapped ? "true" : "false"}
                  onChange={(event) => setProfile((current) => ({
                    ...current,
                    physicallyHandicapped: event.target.value === "" ? null : event.target.value === "true",
                  }))}
                  className="w-full"
                >
                  <option value="">Not specified</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </NativeSelect>
              </label>
              <TextField label="Nationality" value={profile.nationality} onChange={(value) => setProfile((current) => ({ ...current, nationality: value || null }))} required />
            </div>
          )}

          {section === "contact" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                  Work email (managed by your organization)
                  <LockKeyhole className="size-3.5" aria-label="Not editable" />
                </span>
                <Input value={employee.email} disabled />
              </label>
              <TextField label="Personal email" type="email" value={personalEmail} onChange={setPersonalEmail} />
              <TextField label="Mobile number" type="tel" value={phone} onChange={setPhone} />
              <TextField label="Work number" type="tel" value={profile.workNumber} onChange={(value) => setProfile((current) => ({ ...current, workNumber: value || null }))} />
              <TextField label="Residence number" type="tel" value={profile.residenceNumber} onChange={(value) => setProfile((current) => ({ ...current, residenceNumber: value || null }))} />
            </div>
          )}

          {section === "addresses" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextareaField label="Current address" value={profile.currentAddress} onChange={(value) => setProfile((current) => ({ ...current, currentAddress: value || null }))} />
              <TextareaField label="Permanent address" value={profile.permanentAddress} onChange={(value) => setProfile((current) => ({ ...current, permanentAddress: value || null }))} />
            </div>
          )}

          {section === "education" && <EducationEditor records={education} onChange={setEducation} />}
          {section === "summary" && (
            <TextareaField
              label="Professional summary"
              value={profile.professionalSummary}
              onChange={(value) => setProfile((current) => ({ ...current, professionalSummary: value || null }))}
            />
          )}
          {section === "skills" && (
            <TextareaField label="Skills (one per line)" value={skills} onChange={setSkills} />
          )}
          {section === "family" && <FamilyEditor records={familyMembers} onChange={setFamilyMembers} />}
          {section === "experience" && (
            <ExperienceEditor
              records={previousExperience}
              onChange={setPreviousExperience}
              totalWorkExperienceBeforeJoining={totalWorkExperienceBeforeJoining}
              onTotalWorkExperienceChange={setTotalWorkExperienceBeforeJoining}
            />
          )}

          {update.isError && (
            <p role="alert" className="text-sm text-destructive">
              {update.error instanceof Error ? update.error.message : "Could not update profile details."}
            </p>
          )}
          <div className="-mx-4 -mb-4 flex justify-end gap-2 border-t border-border bg-background p-4">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={update.isPending}>Cancel</Button>
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Saving..." : "Update"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
