import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { graphql } from "@/gql";
import type {
  DirectoryEmployeeFieldsFragment,
  DirectoryListQuery,
  DirectoryListQueryVariables,
  DirectoryOrgChildrenQuery,
  DirectoryOrgRootsQuery,
  DirectoryPersonFieldsFragment,
  EmploymentStatus,
  EmploymentType,
} from "@/gql/graphql";
import { gqlRequest } from "@/lib/graphql-client";
import { profilePhotoRefresh } from "@/hooks/profile/useProfilePhoto";

export type DirectoryEmploymentType = EmploymentType;
export type DirectoryEmploymentStatus = EmploymentStatus;
export type DirectoryPerson = DirectoryPersonFieldsFragment;
export type DirectoryEmployee = DirectoryEmployeeFieldsFragment;
export type DirectoryPage = DirectoryListQuery["employeeDirectory"];
export type DirectoryFilters = DirectoryListQueryVariables;
export type OrgNode = DirectoryOrgChildrenQuery["orgTree"][number]["children"][number];
export type OrgNodeWithChildren = DirectoryOrgRootsQuery["orgTree"][number];

graphql(`
  fragment DirectoryPersonFields on DirectoryPerson {
    id
    employeeCode
    firstName
    lastName
    fullName
    designation
  }
`);

graphql(`
  fragment DirectoryEmployeeFields on DirectoryEmployee {
    id
    employeeCode
    firstName
    lastName
    fullName
    workEmail
    phone
    designation
    department
    team
    businessUnit
    costCentre
    location
    employmentType
    status
    joinedAt
    reportsCount
    secondaryManager { ...DirectoryPersonFields }
    manager { ...DirectoryPersonFields }
  }
`);

const DIRECTORY_LIST = graphql(`
  query DirectoryList(
    $page: Int
    $pageSize: Int
    $search: String
    $departmentId: ID
    $designationId: ID
    $locationId: ID
    $teamId: ID
    $managerId: ID
    $businessUnitId: ID
    $costCentreId: ID
    $status: EmploymentStatus
    $employmentType: EmploymentType
    $sortBy: DirectorySortField
    $sortDir: DirectorySortDirection
  ) {
    employeeDirectory(
      page: $page
      pageSize: $pageSize
      search: $search
      departmentId: $departmentId
      designationId: $designationId
      locationId: $locationId
      teamId: $teamId
      managerId: $managerId
      businessUnitId: $businessUnitId
      costCentreId: $costCentreId
      status: $status
      employmentType: $employmentType
      sortBy: $sortBy
      sortDir: $sortDir
    ) {
      total
      page
      pageSize
      items { profilePhotoUrl ...DirectoryEmployeeFields }
    }
  }
`);

const DIRECTORY_CARD = graphql(`
  query DirectoryCard($employeeId: ID!) {
    employeeCard(employeeId: $employeeId) { ...DirectoryEmployeeFields }
  }
`);

const DIRECTORY_MY_MANAGER = graphql(`
  query DirectoryMyManager {
    myManager { ...DirectoryEmployeeFields }
  }
`);

const DIRECTORY_REPORTING_CHAIN = graphql(`
  query DirectoryReportingChain($employeeId: ID) {
    reportingChain(employeeId: $employeeId) { ...DirectoryEmployeeFields }
  }
`);

const DIRECTORY_DIRECT_REPORTS = graphql(`
  query DirectoryDirectReports($employeeId: ID, $page: Int, $pageSize: Int, $search: String) {
    directReports(employeeId: $employeeId, page: $page, pageSize: $pageSize, search: $search) {
      total
      page
      pageSize
      items { ...DirectoryEmployeeFields }
    }
  }
`);

const DIRECTORY_ORG_ROOTS = graphql(`
  query DirectoryOrgRoots($rootId: ID, $departmentId: ID, $locationId: ID, $teamId: ID) {
    orgTree(depth: 1, rootId: $rootId, departmentId: $departmentId, locationId: $locationId, teamId: $teamId) {
      reportsCount
      employee { ...DirectoryEmployeeFields }
      children {
        reportsCount
        employee { ...DirectoryEmployeeFields }
      }
    }
  }
`);

const DIRECTORY_ORG_CHILDREN = graphql(`
  query DirectoryOrgChildren($rootId: ID, $departmentId: ID, $locationId: ID, $teamId: ID) {
    orgTree(rootId: $rootId, depth: 1, departmentId: $departmentId, locationId: $locationId, teamId: $teamId) {
      children {
        reportsCount
        employee { ...DirectoryEmployeeFields }
      }
    }
  }
`);

export const useEmployeeDirectory = (filters: DirectoryFilters = {}) =>
  useQuery({
    ...profilePhotoRefresh,
    queryKey: ["directory", "list", filters],
    placeholderData: keepPreviousData,
    queryFn: () => gqlRequest(DIRECTORY_LIST, filters),
    select: (d) => d.employeeDirectory,
  });

export const useInfiniteEmployeeDirectory = (
  filters: Omit<DirectoryFilters, "page"> = {},
  pageSize = 24,
) =>
  useInfiniteQuery({
    ...profilePhotoRefresh,
    queryKey: ["directory", "infinite-list", filters, pageSize],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => gqlRequest(DIRECTORY_LIST, { ...filters, page: pageParam, pageSize }),
    getNextPageParam: (lastPage) => {
      const { page, pageSize: size, total } = lastPage.employeeDirectory;
      return page * size < total ? page + 1 : undefined;
    },
  });

export const useEmployeeCard = (employeeId?: string) =>
  useQuery({
    queryKey: ["directory", "card", employeeId],
    enabled: !!employeeId,
    queryFn: () => {
      if (!employeeId) throw new Error("employeeId is required");
      return gqlRequest(DIRECTORY_CARD, { employeeId });
    },
    select: (d) => d.employeeCard,
  });

export const useMyManager = () =>
  useQuery({
    queryKey: ["directory", "myManager"],
    queryFn: () => gqlRequest(DIRECTORY_MY_MANAGER),
    select: (d) => d.myManager,
    staleTime: 5 * 60_000, // a reporting line rarely changes
  });

// manager first, then upward; omit employeeId for the signed-in user
export const useReportingChain = (employeeId?: string) =>
  useQuery({
    queryKey: ["directory", "chain", employeeId ?? "me"],
    queryFn: () => gqlRequest(DIRECTORY_REPORTING_CHAIN, { employeeId }),
    select: (d) => d.reportingChain,
  });

export const useDirectReports = (
  v: { employeeId?: string; page?: number; pageSize?: number; search?: string } = {},
  enabled = true,
) =>
  useQuery({
    queryKey: ["directory", "reports", v],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => gqlRequest(DIRECTORY_DIRECT_REPORTS, v),
    select: (d) => d.directReports,
  });

// top of the organisation plus its first level
export const useOrgRoots = (filters: { rootId?: string; departmentId?: string; locationId?: string; teamId?: string } = {}) =>
  useQuery({
    queryKey: ["directory", "tree", "roots", filters],
    queryFn: () => gqlRequest(DIRECTORY_ORG_ROOTS, filters),
    select: (d) => d.orgTree,
  });

// children of one node, fetched when the user expands it
export const useOrgChildren = (
  nodeId: string | undefined,
  enabled: boolean,
  filters: { departmentId?: string; locationId?: string; teamId?: string } = {},
) =>
  useQuery({
    queryKey: ["directory", "tree", nodeId, filters],
    enabled: !!nodeId && enabled,
    queryFn: () => gqlRequest(DIRECTORY_ORG_CHILDREN, { rootId: nodeId, ...filters }),
    select: (d) => d.orgTree[0]?.children ?? [],
  });
