import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Department = { id: string; name: string; parentId: string | null; headId: string | null; isActive: boolean; employeeCount: number };
export type DepartmentPage = { items: Department[]; total: number; page: number; pageSize: number };
type Params = { page?: number; pageSize?: number; search?: string; isActive?: boolean; sort?: string };

export function useDepartments(params: Params = {}) {
  return useQuery({
    queryKey: ["departments", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ departments: DepartmentPage }>(
        `query ($page: Int, $pageSize: Int, $search: String, $isActive: Boolean, $sort: String) {
          departments(page: $page, pageSize: $pageSize, search: $search, isActive: $isActive, sort: $sort) {
            total page pageSize
            items { id name parentId headId isActive employeeCount }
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
    mutationFn: (vars: { name: string; parentId?: string; headId?: string }) =>
      gqlRequest<{ createDepartment: Department }>(
        `mutation ($name: String!, $parentId: ID, $headId: ID) {
          createDepartment(name: $name, parentId: $parentId, headId: $headId) { id name parentId headId isActive employeeCount }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
  });
}

export function useUpdateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; name: string; parentId?: string | null; headId?: string | null }) =>
      gqlRequest<{ updateDepartment: Department }>(
        `mutation ($id: ID!, $name: String!, $parentId: ID, $headId: ID) {
          updateDepartment(id: $id, name: $name, parentId: $parentId, headId: $headId) { id name parentId headId isActive employeeCount }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
  });
}