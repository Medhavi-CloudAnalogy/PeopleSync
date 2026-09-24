import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Department = { id: string; name: string; parentId: string | null; isActive: boolean };

export function useDepartments() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const data = await gqlRequest<{ departments: Department[] }>(
        `query { departments { id name parentId isActive } }`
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