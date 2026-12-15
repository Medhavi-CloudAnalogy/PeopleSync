import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import type { DirectoryEmployee } from "@/hooks/directory/useDirectory";
import type { EmploymentType, EmploymentStatus } from "@/hooks/employees/useEmployees";

export type OrganizationUnit = {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  employeeCount: number;
};

export type OrganizationUnitPage = {
  items: OrganizationUnit[];
  total: number;
  page: number;
  pageSize: number;
};

export type OrganizationHistoryEntry = {
  id: string;
  employeeId: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  effectiveAt: string;
  reason: string | null;
  changedBy: string;
  createdAt: string;
  eventType:
    | "JOINED"
    | "WORK_ANNIVERSARY"
    | "DEPARTMENT_CHANGED"
    | "JOB_TITLE_CHANGED"
    | "LOCATION_CHANGED"
    | "TEAM_CHANGED"
    | "REPORTING_MANAGER_CHANGED"
    | "SECONDARY_MANAGER_CHANGED"
    | "COST_CENTRE_CHANGED"
    | "BUSINESS_UNIT_CHANGED"
    | "EMPLOYMENT_ENDED";
  title: string;
  description: string;
};

export type OrganizationStats = {
  totalActiveEmployees: number;
  byDepartment: { id: string; label: string; count: number }[];
  byDesignation: { id: string; label: string; count: number }[];
  byLocation: { id: string; label: string; count: number }[];
  byTeam: { id: string; label: string; count: number }[];
  byEmploymentType: { id: string; label: string; count: number }[];
  byStatus: { id: string; label: string; count: number }[];
  byBusinessUnit: { id: string; label: string; count: number }[];
  byCostCentre: { id: string; label: string; count: number }[];
};

export type OrganizationAssignment = {
  employeeId: string;
  departmentId?: string | null;
  designationId?: string | null;
  locationId?: string | null;
  teamId?: string | null;
  managerId?: string | null;
  secondaryManagerId?: string | null;
  costCentreId?: string | null;
  businessUnitId?: string | null;
  effectiveAt?: string;
  reason?: string;
};

export function useOrganizationStats(enabled = true) {
  return useQuery({
    queryKey: ["organization", "stats"],
    enabled,
    queryFn: async () => {
      const result = await gqlRequest<{ organizationStats: OrganizationStats }>(`
        query OrganizationStats {
          organizationStats {
            totalActiveEmployees
            byDepartment { id label count }
            byDesignation { id label count }
            byLocation { id label count }
            byTeam { id label count }
            byEmploymentType { id label count }
            byStatus { id label count }
            byBusinessUnit { id label count }
            byCostCentre { id label count }
          }
        }
      `);
      return result.organizationStats;
    },
  });
}

export function useEmployeeOrganizationHistory(employeeId: string) {
  return useQuery({
    queryKey: ["organization", "history", employeeId],
    enabled: !!employeeId,
    queryFn: async () => {
      const result = await gqlRequest<{ employeeOrganizationHistory: OrganizationHistoryEntry[] }>(
        `query ($employeeId: ID!) {
          employeeOrganizationHistory(employeeId: $employeeId) {
            id employeeId field oldValue newValue effectiveAt reason changedBy createdAt
            eventType title description
          }
        }`,
        { employeeId },
      );
      return result.employeeOrganizationHistory;
    },
  });
}

type UnitKind = "costCentres" | "businessUnits";
const unitLabel = (kind: UnitKind) => kind === "costCentres" ? "CostCentre" : "BusinessUnit";

export function useOrganizationUnits(
  kind: UnitKind,
  params: { page?: number; pageSize?: number; search?: string; isActive?: boolean; sort?: string } = {},
) {
  return useQuery({
    queryKey: ["organization", kind, params],
    queryFn: async () => {
      const result = await gqlRequest<Record<UnitKind, OrganizationUnitPage>>(
        `query ($page: Int, $pageSize: Int, $search: String, $isActive: Boolean, $sort: String) {
          ${kind}(page: $page, pageSize: $pageSize, search: $search, isActive: $isActive, sort: $sort) {
            total page pageSize
            items { id name code isActive employeeCount }
          }
        }`,
        params,
      );
      return result[kind];
    },
  });
}

export function useSaveOrganizationUnit(kind: UnitKind) {
  const qc = useQueryClient();
  const capitalized = unitLabel(kind);
  const createOperation = `create${capitalized}`;
  const updateOperation = `update${capitalized}`;
  return useMutation({
    mutationFn: (input: { id?: string; name: string; code: string }) =>
      input.id
        ? gqlRequest(`mutation ($id: ID!, $name: String!, $code: String!) {
            ${updateOperation}(id: $id, name: $name, code: $code) { id name code isActive employeeCount }
          }`, input)
        : gqlRequest(`mutation ($name: String!, $code: String!) {
            ${createOperation}(name: $name, code: $code) { id name code isActive employeeCount }
          }`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["organization", kind] }),
  });
}

export function useAssignEmployeeOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: OrganizationAssignment) =>
      gqlRequest(`mutation ($input: OrganizationAssignmentInput!) {
        assignEmployeeOrganization(input: $input) { id }
      }`, { input }),
    onSuccess: () => invalidateOrganization(qc),
  });
}

export function useBulkAssignEmployeeOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (inputs: OrganizationAssignment[]) =>
      gqlRequest(`mutation ($inputs: [OrganizationAssignmentInput!]!) {
        bulkAssignEmployeeOrganization(inputs: $inputs)
      }`, { inputs }),
    onSuccess: () => invalidateOrganization(qc),
  });
}

export function useReassignManager() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<OrganizationAssignment, "departmentId" | "designationId" | "locationId" | "teamId" | "costCentreId" | "businessUnitId">) =>
      gqlRequest(`mutation (
        $employeeId: ID!, $managerId: ID, $secondaryManagerId: ID, $effectiveAt: String, $reason: String
      ) {
        reassignManager(
          employeeId: $employeeId, managerId: $managerId,
          secondaryManagerId: $secondaryManagerId, effectiveAt: $effectiveAt, reason: $reason
        ) { id }
      }`, input),
    onSuccess: () => invalidateOrganization(qc),
  });
}

export function useSetOrganizationUnitActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { entity: "Department" | "Designation" | "Location" | "Team" | "CostCentre" | "BusinessUnit"; id: string; isActive: boolean }) =>
      gqlRequest(`mutation ($entity: String!, $id: ID!, $isActive: Boolean!) {
        setOrganizationUnitActive(entity: $entity, id: $id, isActive: $isActive)
      }`, input),
    onSuccess: () => invalidateOrganization(qc),
  });
}

const invalidateOrganization = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ["organization"] });
  void qc.invalidateQueries({ queryKey: ["departments"] });
  void qc.invalidateQueries({ queryKey: ["designations"] });
  void qc.invalidateQueries({ queryKey: ["locations"] });
  void qc.invalidateQueries({ queryKey: ["teams"] });
  void qc.invalidateQueries({ queryKey: ["directory"] });
  void qc.invalidateQueries({ queryKey: ["employees"] });
};

export async function exportEmployeeDirectory(filters: {
  search?: string;
  departmentId?: string;
  designationId?: string;
  locationId?: string;
  teamId?: string;
  managerId?: string;
  status?: EmploymentStatus;
  employmentType?: EmploymentType;
}) {
  const items: DirectoryEmployee[] = [];
  let page = 1;
  let total = 0;
  do {
    const result = await gqlRequest<{ employeeDirectory: { items: DirectoryEmployee[]; total: number } }>(`
      query ($page: Int, $pageSize: Int, $search: String, $departmentId: ID, $designationId: ID,
        $locationId: ID, $teamId: ID, $managerId: ID, $status: EmploymentStatus, $employmentType: EmploymentType) {
        employeeDirectory(
          page: $page, pageSize: $pageSize, search: $search, departmentId: $departmentId,
          designationId: $designationId, locationId: $locationId, teamId: $teamId, managerId: $managerId,
          status: $status, employmentType: $employmentType
        ) {
          total
          items {
            id employeeCode firstName lastName fullName workEmail phone designation department team location
            employmentType status joinedAt reportsCount
            manager { id employeeCode firstName lastName fullName designation }
          }
        }
      }
    `, { ...filters, page, pageSize: 100 });
    items.push(...result.employeeDirectory.items);
    total = result.employeeDirectory.total;
    page += 1;
  } while (items.length < total);
  return items;
}
