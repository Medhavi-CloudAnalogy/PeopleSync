import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Team = { id: string; name: string; isActive: boolean; department: { id: string; name: string } };
export type TeamPage = { items: Team[]; total: number; page: number; pageSize: number };
type Params = { page?: number; pageSize?: number; search?: string; departmentId?: string };

export function useTeams(params: Params = {}) {
  return useQuery({
    queryKey: ["teams", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ teams: TeamPage }>(
        `query ($page: Int, $pageSize: Int, $search: String, $departmentId: ID) {
          teams(page: $page, pageSize: $pageSize, search: $search, departmentId: $departmentId) {
            total page pageSize
            items { id name isActive department { id name } }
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
    mutationFn: (vars: { name: string; departmentId: string }) =>
      gqlRequest<{ createTeam: Team }>(
        `mutation ($name: String!, $departmentId: ID!) {
          createTeam(name: $name, departmentId: $departmentId) {
            id name isActive department { id name }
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
    mutationFn: (vars: { id: string; name: string; departmentId: string }) =>
      gqlRequest<{ updateTeam: Team }>(
        `mutation ($id: ID!, $name: String!, $departmentId: ID!) {
          updateTeam(id: $id, name: $name, departmentId: $departmentId) {
            id name isActive department { id name }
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