import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Designation =
    {
        id: string;
        title: string;
        level: number | null;
        grade: string | null;
        isActive: boolean;
        employeeCount: number
    };
export type DesignationPage =
    {
        items: Designation[];
        total: number;
        page: number;
        pageSize: number
    };
type Params = { page?: number; pageSize?: number; search?: string; isActive?: boolean; sort?: string };

export function useDesignations(params: Params = {}) {
    return useQuery({
        queryKey: ["designations", params],
        placeholderData: keepPreviousData,
        queryFn: async () => {
            const data = await gqlRequest<{ designations: DesignationPage }>(
                `query ($page: Int, $pageSize: Int, $search: String, $isActive: Boolean, $sort: String) {
          designations(page: $page, pageSize: $pageSize, search: $search, isActive: $isActive, sort: $sort) {
            total page pageSize
            items { id title level grade isActive employeeCount }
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
        mutationFn: (vars: { title: string; level?: number; grade?: string }) =>
            gqlRequest<{ createDesignation: Designation }>(
                `mutation ($title: String!, $level: Int, $grade: String) {
          createDesignation(title: $title, level: $level, grade: $grade) { id title level grade isActive employeeCount }
        }`,
                vars
            ),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["designations"] }),
    });
}

export function useUpdateDesignation() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (vars: { id: string; title: string; level?: number; grade?: string }) =>
            gqlRequest<{ updateDesignation: Designation }>(
                `mutation ($id: ID!, $title: String!, $level: Int, $grade: String) {
          updateDesignation(id: $id, title: $title, level: $level, grade: $grade) { id title level grade isActive employeeCount }
        }`,
                vars
            ),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["designations"] }),
    });
}