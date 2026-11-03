import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from "@/lib/graphql-client";

type TaskKind = 'BILLABLE' | 'NON_BILLABLE' | 'LEARNING';
type PersonRef = { id: string; employeeCode?: string; firstName: string; lastName: string };

export type ProjectTask = { id: string; code: string; name: string; kind: TaskKind; isActive: boolean };
export type ProjectMember = { id: string; role: 'MANAGER' | 'MEMBER'; employee: PersonRef };
export type Project = {
  id: string; code: string; name: string; clientName: string | null;
  status: 'ACTIVE' | 'ON_HOLD' | 'CLOSED'; startsOn: string | null; endsOn: string | null;
  members: ProjectMember[]; tasks: ProjectTask[];
  createdAt: string; updatedAt: string; createdBy: string | null; updatedBy: string | null;
};
export type ProjectPage = { items: Project[]; total: number; page: number; pageSize: number };

export interface AllocatedProject {
  id: string;
  code: string;
  name: string;
  clientName: string | null;
  role: "MANAGER" | "MEMBER";
  status: "ACTIVE" | "ON_HOLD" | "CLOSED";
  managers: PersonRef[];
  startsOn: string | null;
  endsOn: string | null;
  tasks: { id: string; code: string; name: string; kind: "BILLABLE" | "NON_BILLABLE" | "LEARNING" }[];
}


const PROJECT = `id code name clientName status startsOn endsOn
  createdAt updatedAt createdBy updatedBy
  members { id role employee { id employeeCode firstName lastName } }
  tasks { id code name kind isActive }`;

export const useProjects = (v: { page?: number; pageSize?: number; search?: string; status?: string } = {}) =>
  useQuery({
    queryKey: ['projects', 'list', v],
    queryFn: () => gqlRequest<{ projects: ProjectPage }>(
      `query($page: Int, $pageSize: Int, $search: String, $status: ProjectStatus) {
        projects(page: $page, pageSize: $pageSize, search: $search, status: $status) {
          total page pageSize items { ${PROJECT} } } }`, v),
    select: (d) => d.projects,
  });

export const useProject = (id?: string) =>
  useQuery({
    queryKey: ['projects', 'detail', id],
    enabled: !!id,
    queryFn: () => gqlRequest<{ project: Project | null }>(`query($id: ID!) { project(id: $id) { ${PROJECT} } }`, { id }),
    select: (d) => d.project,
  });

// every mutation returns the updated project; invalidating ['projects'] also refreshes the picker
const useProjectMutation = <V extends Record<string, unknown>>(query: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => gqlRequest(query, vars),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
};

type ProjectInput = { code: string; name: string; clientName?: string; startsOn?: string; endsOn?: string };

export const useCreateProject = () =>
  useProjectMutation<{ input: ProjectInput }>(`mutation($input: ProjectInput!) { createProject(input: $input) { id } }`);
export const useUpdateProject = () =>
  useProjectMutation<{ id: string; input: ProjectInput }>(`mutation($id: ID!, $input: ProjectInput!) { updateProject(id: $id, input: $input) { id } }`);
export const useSetProjectStatus = () =>
  useProjectMutation<{ id: string; status: 'ACTIVE' | 'ON_HOLD' | 'CLOSED' }>(`mutation($id: ID!, $status: ProjectStatus!) { setProjectStatus(id: $id, status: $status) { id } }`);
export const useSetProjectMember = () =>
  useProjectMutation<{ projectId: string; employeeId: string; role?: 'MANAGER' | 'MEMBER' }>(
    `mutation($projectId: ID!, $employeeId: ID!, $role: ProjectRole) { setProjectMember(projectId: $projectId, employeeId: $employeeId, role: $role) { id } }`);
export const useRemoveProjectMember = () =>
  useProjectMutation<{ projectId: string; employeeId: string }>(
    `mutation($projectId: ID!, $employeeId: ID!) { removeProjectMember(projectId: $projectId, employeeId: $employeeId) { id } }`);
export const useCreateProjectTask = () =>
  useProjectMutation<{ projectId: string; input: { name: string; kind?: TaskKind } }>(
    `mutation($projectId: ID!, $input: ProjectTaskInput!) { createProjectTask(projectId: $projectId, input: $input) { id } }`);
export const useUpdateProjectTask = () =>
  useProjectMutation<{ id: string; input: { name: string; kind?: TaskKind } }>(
    `mutation($id: ID!, $input: ProjectTaskInput!) { updateProjectTask(id: $id, input: $input) { id } }`);
export const useSetProjectTaskActive = () =>
  useProjectMutation<{ id: string; isActive: boolean }>(`mutation($id: ID!, $isActive: Boolean!) { setProjectTaskActive(id: $id, isActive: $isActive) { id } }`);


// feeds the Add Time Entry picker and the Projects Allocated tab; `search` matches name, code and client
export const useAllocatedProjects = (search?: string) =>
  useQuery({
    queryKey: ["projects", "allocated", search ?? ""],
    queryFn: () =>
      gqlRequest<{ myAllocatedProjects: AllocatedProject[] }>(
        `query($search: String) { myAllocatedProjects(search: $search) {
          id code name clientName role status startsOn endsOn
          managers { id firstName lastName }
          tasks { id code name kind } } }`,
        { search },
      ),
    select: (d) => d.myAllocatedProjects,
  });