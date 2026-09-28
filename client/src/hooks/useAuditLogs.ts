import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type AuditLog = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  changes: string | null;
  actorEmail: string | null;
  createdAt: string;
};
export type AuditLogPage = { items: AuditLog[]; total: number; page: number; pageSize: number };
type Params = { page?: number; pageSize?: number; search?: string; entity?: string };

export function useAuditLogs(params: Params = {}) {
  return useQuery({
    queryKey: ["auditLogs", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ auditLogs: AuditLogPage }>(
        `query ($page: Int, $pageSize: Int, $search: String, $entity: String) {
          auditLogs(page: $page, pageSize: $pageSize, search: $search, entity: $entity) {
            total page pageSize
            items { id action entity entityId changes actorEmail createdAt }
          }
        }`,
        params
      );
      return data.auditLogs;
    },
  });
}