import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Department = { id: string; name: string; parentId: string | null; isActive: boolean };
export type DepartmentPage = { items: Department[]; total: number; page: number; pageSize: number };
type Params = { page?: number; pageSize?: number; search?: string };

export function useDepartments(params: Params = {}) {
  return useQuery({
    queryKey: ["departments", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ departments: DepartmentPage }>(
        `query ($page: Int, $pageSize: Int, $search: String) {
          departments(page: $page, pageSize: $pageSize, search: $search) {
            total page pageSize
            items { id name parentId isActive }
          }
        }`,
        params
      );
      return data.departments;
    },
  });
}

export function useCreateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { name: string; parentId?: string }) =>
      gqlRequest<{ createDepartment: Department }>(
        `mutation ($name: String!, $parentId: ID) {
          createDepartment(name: $name, parentId: $parentId) { id name parentId isActive }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
  });
}

export function useUpdateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; name: string }) =>
      gqlRequest<{ updateDepartment: Department }>(
        `mutation ($id: ID!, $name: String!) {
          updateDepartment(id: $id, name: $name) { id name parentId isActive }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
  });
}