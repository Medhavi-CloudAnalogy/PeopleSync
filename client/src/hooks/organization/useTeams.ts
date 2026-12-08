import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Team = { id: string; name: string; isActive: boolean; leadId: string | null; employeeCount: number; department: { id: string; name: string } };
export type TeamPage = { items: Team[]; total: number; page: number; pageSize: number };
type Params = { page?: number; pageSize?: number; search?: string; departmentId?: string; isActive?: boolean; sort?: string };

export function useTeams(params: Params = {}) {
  return useQuery({
    queryKey: ["teams", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ teams: TeamPage }>(
        `query ($page: Int, $pageSize: Int, $search: String, $departmentId: ID, $isActive: Boolean, $sort: String) {
          teams(page: $page, pageSize: $pageSize, search: $search, departmentId: $departmentId, isActive: $isActive, sort: $sort) {
            total page pageSize
            items { id name isActive leadId employeeCount department { id name } }
          }
        }`,
        params
      );
      return data.teams;
    },
  });
}

export function useCreateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { name: string; departmentId: string; leadId?: string }) =>
      gqlRequest<{ createTeam: Team }>(
        `mutation ($name: String!, $departmentId: ID!, $leadId: ID) {
          createTeam(name: $name, departmentId: $departmentId, leadId: $leadId) {
            id name isActive leadId employeeCount department { id name }
          }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}

export function useUpdateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; name: string; departmentId: string; leadId?: string | null }) =>
      gqlRequest<{ updateTeam: Team }>(
        `mutation ($id: ID!, $name: String!, $departmentId: ID!, $leadId: ID) {
          updateTeam(id: $id, name: $name, departmentId: $departmentId, leadId: $leadId) {
            id name isActive leadId employeeCount department { id name }
          }
        }`,
        vars
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["teams"] });
      void qc.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}