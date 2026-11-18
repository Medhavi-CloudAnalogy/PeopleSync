import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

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

export type Employee = EmployeeListItem & {
    phone: string | null;
    personalEmail: string | null;
    dateOfBirth: string | null;
    gender: Gender | null;
    employmentType: EmploymentType | null;
    joinedAt: string | null;
    probationEndsAt: string | null;
    exitedAt: string | null;
   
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
        queryKey: ["employee", id],
        enabled: !!id,
        queryFn: async () => {
            const data = await gqlRequest<{ employee: Employee | null }>(
                `query ($id: ID!) {
          employee(id: $id) {
            ${LIST_FIELDS}
            phone personalEmail dateOfBirth gender employmentType
            joinedAt probationEndsAt exitedAt
                        emergencyContacts { id name relationship phone isPrimary }
            bankAccount { id accountHolder bankName ifsc accountLast4 accountNumber }
          }
        }`,
                { id }
            );
            return data.employee;
        },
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
