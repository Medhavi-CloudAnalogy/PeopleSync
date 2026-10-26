import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Designation =
    {
        id: string;
        title: string;
        level: number | null;
        isActive: boolean
    };
export type DesignationPage =
    {
        items: Designation[];
        total: number;
        page: number;
        pageSize: number
    };
type Params = { page?: number; pageSize?: number; search?: string };

export function useDesignations(params: Params = {}) {
    return useQuery({
        queryKey: ["designations", params],
        placeholderData: keepPreviousData,
        queryFn: async () => {
            const data = await gqlRequest<{ designations: DesignationPage }>(
                `query ($page: Int, $pageSize: Int, $search: String) {
          designations(page: $page, pageSize: $pageSize, search: $search) {
            total page pageSize
            items { id title level isActive }
          }
        }`,
                params
            );
            return data.designations;
        },
    });
}

export function useCreateDesignation() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (vars: { title: string; level?: number }) =>
            gqlRequest<{ createDesignation: Designation }>(
                `mutation ($title: String!, $level: Int) {
          createDesignation(title: $title, level: $level) { id title level isActive }
        }`,
                vars
            ),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["designations"] }),
    });
}

export function useUpdateDesignation() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (vars: { id: string; title: string; level?: number }) =>
            gqlRequest<{ updateDesignation: Designation }>(
                `mutation ($id: ID!, $title: String!, $level: Int) {
          updateDesignation(id: $id, title: $title, level: $level) { id title level isActive }
        }`,
                vars
            ),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["designations"] }),
    });
}