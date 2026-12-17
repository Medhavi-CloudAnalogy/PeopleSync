import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import { useAuth } from "@/providers/AuthProvider";
import { profilePhotoRefresh } from "@/hooks/profile/useProfilePhoto";

export type EmploymentStatus = "ACTIVE" | "ON_NOTICE" | "EXITED";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERN";
export type Gender = "MALE" | "FEMALE" | "OTHER";
export type CreateEmployeeInput = {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    personalEmail?: string;
    dateOfBirth?: string;
    gender?: Gender;
    departmentId: string;
    designationId: string;
    locationId: string;
    teamId?: string;
    managerId?: string;
    employmentType?: EmploymentType;
    joinedAt: string;
    probationEndsAt?: string;
};
export type UpdateEmployeeInput = Partial<Omit<CreateEmployeeInput, "email">> & {
  middleName?: string | null;
  displayName?: string | null;
  jobDetails?: Partial<EmployeeJobProfileDetails> | null;
  secondaryManagerId?: string | null;
  costCentreId?: string | null;
  businessUnitId?: string | null;
  effectiveAt?: string;
  reason?: string;
};


export type EmployeeListItem = {
    id: string;
    employeeCode: string;
    email: string;
    firstName: string;
    lastName: string;
    status: EmploymentStatus;
    role: "SUPER_ADMIN" | "ADMIN" | "HR" | "MANAGER" | "EMPLOYEE"; // add this line
    department: { id: string; name: string };
    designation: { id: string; title: string };
    location: { id: string; name: string };
    team: { id: string; name: string } | null;
    manager: { id: string; employeeCode: string; firstName: string; lastName: string } | null;
    secondaryManager: { id: string; employeeCode: string; firstName: string; lastName: string } | null;
    costCentre: { id: string; name: string; code: string } | null;
    businessUnit: { id: string; name: string; code: string } | null;
};

export type EmployeeEducation = {
  qualification: string;
  branch: string | null;
  degree: string | null;
  grade: string | null;
  institution: string | null;
  location: string | null;
  startedAt: string | null;
  completedAt: string | null;
};

export type EmployeeFamilyMember = {
  name: string;
  relation: string;
  dateOfBirth: string | null;
  contactNumber: string | null;
};

export type EmployeeExperience = {
  companyName: string;
  jobTitle: string | null;
  startDate: string | null;
  endDate: string | null;
  totalTenure: string | null;
};

export type EmployeeJobProfileDetails = {
  airTicketPolicy: string | null;
  attendanceNumber: string | null;
  attendancePenalizationPolicy: string | null;
  attendanceTimeTrackingPolicy: string | null;
  band: string | null;
  contractStatus: string | null;
  expensePolicy: string | null;
  grade: string | null;
  hiringType: string | null;
  holidayCalendar: string | null;
  joiningEntity: string | null;
  leavePlan: string | null;
  loanPolicy: string | null;
  noticePeriod: string | null;
  overtime: string | null;
  payBand: string | null;
  payGrade: string | null;
  payrollTimeSource: string | null;
  secondaryJobTitle: string | null;
  shift: string | null;
  shiftAllowancePolicy: string | null;
  shiftWeeklyOffRule: string | null;
  timeType: string | null;
  timesheetPolicy: string | null;
  weeklyOffPolicy: string | null;
  workerType: string | null;
};

export type EmployeeProfileDetails = {
  middleName: string | null;
  displayName: string | null;
  maritalStatus: string | null;
  bloodGroup: string | null;
  physicallyHandicapped: boolean | null;
  nationality: string | null;
  workNumber: string | null;
  residenceNumber: string | null;
  currentAddress: string | null;
  permanentAddress: string | null;
  professionalSummary: string | null;
  totalWorkExperienceBeforeJoining: string | null;
  whatILoveAboutJob: string | null;
  interestsAndHobbies: string | null;
  skills: string[];
  education: EmployeeEducation[];
  familyMembers: EmployeeFamilyMember[];
  previousExperience: EmployeeExperience[];
  jobDetails: EmployeeJobProfileDetails;
};

export type IdentityDocumentSlot = "PAN" | "PHOTO_ID" | "ADDRESS_PROOF";
export type IdentityDocumentType = "PAN" | "AADHAAR";
export type IdentityDocumentFile = {
  id: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
};
export type IdentityDocument = {
  id: string;
  slot: IdentityDocumentSlot;
  type: IdentityDocumentType;
  number: string | null;
  numberLast4: string;
  nameOnDocument: string;
  dateOfBirth: string | null;
  parentName: string | null;
  address: string | null;
  gender: Gender | null;
  enrollmentNumber: string | null;
  files: IdentityDocumentFile[];
  verified: boolean;
  verifiedAt: string | null;
};
export type PayrollProfile = {
  id: string;
  paymentMode: "BANK_TRANSFER" | "CHEQUE" | "CASH";
  bankBranch: string | null;
  payCycle: "MONTHLY" | "BIWEEKLY" | "WEEKLY";
  taxRegime: "NEW" | "OLD";
  pfEnabled: boolean;
  pfNumber: string | null;
  uan: string | null;
  pfJoinedAt: string | null;
  pfAccountName: string | null;
  esiEligible: boolean;
  esiNumber: string | null;
  lwfEnabled: boolean;
};

export type Employee = EmployeeListItem & {
    profilePhotoUrl: string | null;
    hasOwnProfilePhoto: boolean;
    secondLevelManager: { id: string; employeeCode: string; firstName: string; lastName: string } | null;
    phone: string | null;
    personalEmail: string | null;
    dateOfBirth: string | null;
    gender: Gender | null;
    employmentType: EmploymentType | null;
    joinedAt: string | null;
    probationEndsAt: string | null;
    exitedAt: string | null;
    profileDetails: EmployeeProfileDetails;
    identityDocuments: IdentityDocument[];
    payrollProfile: PayrollProfile | null;
   
    emergencyContacts: { id: string; name: string; relationship: string; phone: string; isPrimary: boolean }[];
    // Bank account details are loaded with the employee detail query.
    bankAccount: {
        id: string;
        accountHolder: string;
        bankName: string;
        ifsc: string;
        accountLast4: string;
        accountNumber: string | null;
    } | null;
};

export type EmployeePage = { items: EmployeeListItem[]; total: number; page: number; pageSize: number };
type ListParams = { page?: number; pageSize?: number; search?: string; departmentId?: string; status?: EmploymentStatus };
export type UpdateMyProfileInput = {
  phone?: string | null;
  personalEmail?: string | null;
  dateOfBirth?: string | null;
  gender?: Gender | null;
} & Partial<Omit<EmployeeProfileDetails, "jobDetails">> & {
  jobDetails?: Partial<EmployeeJobProfileDetails> | null;
};

const LIST_FIELDS = `
  id employeeCode email firstName lastName status role
  department { id name }
  designation { id title }
  location { id name }
  team { id name }
  manager { id employeeCode firstName lastName }
  secondaryManager { id employeeCode firstName lastName }
  costCentre { id name code }
  businessUnit { id name code }
`;

const PROFILE_FIELDS = `
  ${LIST_FIELDS}
  profilePhotoUrl hasOwnProfilePhoto
  secondLevelManager { id employeeCode firstName lastName }
  phone personalEmail dateOfBirth gender employmentType
  joinedAt probationEndsAt exitedAt
  emergencyContacts { id name relationship phone isPrimary }
  bankAccount { id accountHolder bankName ifsc accountLast4 accountNumber }
  profileDetails {
    middleName displayName maritalStatus bloodGroup physicallyHandicapped nationality
    workNumber residenceNumber currentAddress permanentAddress professionalSummary
    totalWorkExperienceBeforeJoining whatILoveAboutJob interestsAndHobbies skills
    education { qualification branch degree grade institution location startedAt completedAt }
    familyMembers { name relation dateOfBirth contactNumber }
    previousExperience { companyName jobTitle startDate endDate totalTenure }
    jobDetails {
      airTicketPolicy attendanceNumber attendancePenalizationPolicy attendanceTimeTrackingPolicy
      band contractStatus expensePolicy grade hiringType holidayCalendar joiningEntity leavePlan
      loanPolicy noticePeriod overtime payBand payGrade payrollTimeSource secondaryJobTitle shift
      shiftAllowancePolicy shiftWeeklyOffRule timeType timesheetPolicy weeklyOffPolicy workerType
    }
  }
  identityDocuments {
    id slot type number numberLast4 nameOnDocument dateOfBirth parentName address gender
    enrollmentNumber verified verifiedAt
    files { id fileName contentType fileSize createdAt }
  }
  payrollProfile {
    id paymentMode bankBranch payCycle taxRegime pfEnabled pfNumber uan pfJoinedAt
    pfAccountName esiEligible esiNumber lwfEnabled
  }
`;

export function useEmployees(params: ListParams = {}) {
    return useQuery({
        queryKey: ["employees", params],
        placeholderData: keepPreviousData,
        queryFn: async () => {
            const data = await gqlRequest<{ employees: EmployeePage }>(
                `query ($page: Int, $pageSize: Int, $search: String, $departmentId: ID, $status: EmploymentStatus) {
          employees(page: $page, pageSize: $pageSize, search: $search, departmentId: $departmentId, status: $status) {
            total page pageSize
            items { ${LIST_FIELDS} }
          }
        }`,
                params
            );
            return data.employees;
        },
    });
}

export function useEmployee(id: string) {
    return useQuery({
        ...profilePhotoRefresh,
        queryKey: ["employee", id],
        enabled: !!id,
        queryFn: async () => {
            const data = await gqlRequest<{ employee: Employee | null }>(
                `query ($id: ID!) {
          employee(id: $id) {
            ${PROFILE_FIELDS}
          }
        }`,
                { id }
            );
            return data.employee;
        },
    });
}

export function useMyProfile() {
    const { firebaseUser } = useAuth();
    return useQuery({
        ...profilePhotoRefresh,
        queryKey: ["myProfile", firebaseUser?.uid],
        enabled: !!firebaseUser,
        queryFn: async () => {
            const data = await gqlRequest<{ myProfile: Employee | null }>(`
              query MyProfile {
                myProfile {
                  ${PROFILE_FIELDS}
                }
              }
            `);
            return data.myProfile;
        },
    });
}

export function useUpdateMyProfile() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: UpdateMyProfileInput) =>
            gqlRequest<{ updateMyProfile: Employee }>(
                `mutation UpdateMyProfile($input: MyProfileUpdateInput!) {
                  updateMyProfile(input: $input) { id }
                }`,
                { input },
            ),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["myProfile"] });
            void qc.invalidateQueries({ queryKey: ["employee"] });
        },
    });
}

function invalidatePrivateEmployeeQueries(qc: ReturnType<typeof useQueryClient>, employeeId: string) {
    void qc.invalidateQueries({ queryKey: ["employee", employeeId] });
    void qc.invalidateQueries({ queryKey: ["myProfile"] });
}

export function useUpdateEmployeeProfile(employeeId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: UpdateMyProfileInput) =>
            gqlRequest<{ updateEmployeeProfile: Employee }>(
                `mutation UpdateEmployeeProfile($employeeId: ID!, $input: MyProfileUpdateInput!) {
                  updateEmployeeProfile(employeeId: $employeeId, input: $input) { id }
                }`,
                { employeeId, input },
            ),
        onSuccess: () => invalidatePrivateEmployeeQueries(qc, employeeId),
    });
}

export type IdentityDocumentInput = {
  slot: IdentityDocumentSlot;
  type: IdentityDocumentType;
  number?: string;
  nameOnDocument: string;
  dateOfBirth?: string | null;
  parentName?: string | null;
  address?: string | null;
  gender?: Gender | null;
  enrollmentNumber?: string | null;
};

export type PayrollProfileInput = Partial<Omit<PayrollProfile, "id">>;

export function useSaveIdentityDocument(employeeId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: IdentityDocumentInput) =>
            gqlRequest<{ saveIdentityDocument: IdentityDocument }>(
                `mutation SaveIdentityDocument($employeeId: ID!, $input: IdentityDocumentInput!) {
                  saveIdentityDocument(employeeId: $employeeId, input: $input) { id }
                }`,
                { employeeId, input },
            ),
        onSuccess: () => invalidatePrivateEmployeeQueries(qc, employeeId),
    });
}

export function useVerifyIdentityDocument(employeeId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, verified }: { id: string; verified: boolean }) =>
            gqlRequest<{ verifyIdentityDocument: IdentityDocument }>(
                `mutation VerifyIdentityDocument($id: ID!, $verified: Boolean!) {
                  verifyIdentityDocument(id: $id, verified: $verified) { id }
                }`,
                { id, verified },
            ),
        onSuccess: () => invalidatePrivateEmployeeQueries(qc, employeeId),
    });
}

export function useCreateIdentityDocumentUploadUrl() {
    return useMutation({
        mutationFn: (input: { documentId: string; fileName: string; contentType: string; fileSize: number }) =>
            gqlRequest<{ createIdentityDocumentUploadUrl: { uploadUrl: string; objectKey: string } }>(
                `mutation CreateIdentityDocumentUploadUrl($documentId: ID!, $fileName: String!, $contentType: String!, $fileSize: Int!) {
                  createIdentityDocumentUploadUrl(documentId: $documentId, fileName: $fileName, contentType: $contentType, fileSize: $fileSize) {
                    uploadUrl objectKey
                  }
                }`,
                input,
            ),
    });
}

export function useRegisterIdentityDocumentFile(employeeId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: { documentId: string; objectKey: string; fileName: string; contentType: string; fileSize: number }) =>
            gqlRequest<{ registerIdentityDocumentFile: IdentityDocumentFile }>(
                `mutation RegisterIdentityDocumentFile($documentId: ID!, $objectKey: String!, $fileName: String!, $contentType: String!, $fileSize: Int!) {
                  registerIdentityDocumentFile(documentId: $documentId, objectKey: $objectKey, fileName: $fileName, contentType: $contentType, fileSize: $fileSize) {
                    id fileName contentType fileSize createdAt
                  }
                }`,
                input,
            ),
        onSuccess: () => invalidatePrivateEmployeeQueries(qc, employeeId),
    });
}

export function useGetIdentityDocumentDownloadUrl() {
    return useMutation({
        mutationFn: (fileId: string) =>
            gqlRequest<{ getIdentityDocumentDownloadUrl: { downloadUrl: string } }>(
                `mutation GetIdentityDocumentDownloadUrl($fileId: ID!) {
                  getIdentityDocumentDownloadUrl(fileId: $fileId) { downloadUrl }
                }`,
                { fileId },
            ),
    });
}

export function useRemoveIdentityDocumentFile(employeeId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (fileId: string) =>
            gqlRequest<{ removeIdentityDocumentFile: boolean }>(
                `mutation RemoveIdentityDocumentFile($fileId: ID!) {
                  removeIdentityDocumentFile(fileId: $fileId)
                }`,
                { fileId },
            ),
        onSuccess: () => invalidatePrivateEmployeeQueries(qc, employeeId),
    });
}

export function useUpsertPayrollProfile(employeeId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: PayrollProfileInput) =>
            gqlRequest<{ upsertPayrollProfile: PayrollProfile }>(
                `mutation UpsertPayrollProfile($employeeId: ID!, $input: PayrollProfileInput!) {
                  upsertPayrollProfile(employeeId: $employeeId, input: $input) { id }
                }`,
                { employeeId, input },
            ),
        onSuccess: () => invalidatePrivateEmployeeQueries(qc, employeeId),
    });
}



export function useCreateEmployee() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: CreateEmployeeInput) =>
            gqlRequest<{ createEmployee: Employee }>(
                `mutation ($input: CreateEmployeeInput!) {
          createEmployee(input: $input) { id employeeCode }
        }`,
                { input }
            ),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["employees"] });
            void qc.invalidateQueries({ queryKey: ["directory"] });
        },
    });
}


export function useUpdateEmployee(id: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (input: UpdateEmployeeInput) =>
            gqlRequest<{ updateEmployee: Employee }>(
                `mutation ($id: ID!, $input: UpdateEmployeeInput!) {
          updateEmployee(id: $id, input: $input) { id }
        }`,
                { id, input }
            ),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["employee", id] });
            qc.invalidateQueries({ queryKey: ["employees"] });
            qc.invalidateQueries({ queryKey: ["directory"] });
        },
    });
}

export function useExitEmployee(id: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (exitedAt: string) =>
            gqlRequest<{ exitEmployee: Employee }>(
                `mutation ($id: ID!, $exitedAt: String!) {
          exitEmployee(id: $id, exitedAt: $exitedAt) { id status }
        }`,
                { id, exitedAt }
            ),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["employee", id] });
            qc.invalidateQueries({ queryKey: ["employees"] });
            qc.invalidateQueries({ queryKey: ["directory"] });
        },
    });
}

export function useChangeEmployeeRole(id: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (role: EmployeeListItem["role"]) =>
            gqlRequest<{ changeEmployeeRole: Employee }>(
                `mutation ($id: ID!, $role: Role!) {
          changeEmployeeRole(id: $id, role: $role) { id }
        }`,
                { id, role }
            ),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["employee", id] });
            qc.invalidateQueries({ queryKey: ["employees"] });
            qc.invalidateQueries({ queryKey: ["directory"] });
        },
    });
}
