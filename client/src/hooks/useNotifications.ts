import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type NotificationType =
  | "LEAVE_REQUESTED"
  | "LEAVE_APPROVED"
  | "LEAVE_REJECTED"
  | "LEAVE_CANCELLED"
  | "REGULARIZATION_REQUESTED"
  | "REGULARIZATION_APPROVED"
  | "REGULARIZATION_REJECTED"
  | "REGULARIZATION_CANCELLED"
  | "TIMESHEET_SUBMITTED"
  | "TIMESHEET_APPROVED"
  | "TIMESHEET_REJECTED"
  | "PROJECT_ASSIGNED"
  | "PROJECT_ROLE_CHANGED"
  | "PROJECT_REMOVED"
  | "TICKET_RAISED"
  | "OBJECTIVE_APPROVAL_REQUESTED"
  | "OBJECTIVE_CHANGE_REQUESTED"
  | "OBJECTIVE_ASSIGNED"
  | "OBJECTIVE_REVIEWED";

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  entity: string;
  entityId: string;
  link: string;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  items: AppNotification[];
  total: number;
  page: number;
  pageSize: number;
};

export type NotificationParams = { page?: number; pageSize?: number; unreadOnly?: boolean };

const COUNT_KEY = ["notifications", "unread-count"] as const;
const LIST_KEY = ["notifications", "list"] as const;

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: COUNT_KEY,
    queryFn: async () => {
      const data = await gqlRequest<{ unreadNotificationCount: number }>(
        `query { unreadNotificationCount }`,
      );
      return data.unreadNotificationCount;
    },
  });
}

export function useNotifications(params: NotificationParams = {}, enabled = false) {
  return useQuery({
    queryKey: [...LIST_KEY, params],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ notifications: NotificationPage }>(
        `query ($page: Int, $pageSize: Int, $unreadOnly: Boolean) {
          notifications(page: $page, pageSize: $pageSize, unreadOnly: $unreadOnly) {
            total page pageSize
            items { id type title body entity entityId link readAt createdAt }
          }
        }`,
        params,
      );
      return data.notifications;
    },
  });
}

function useNotificationInvalidation() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: COUNT_KEY }),
      queryClient.invalidateQueries({ queryKey: LIST_KEY }),
    ]);
}

export function useMarkNotificationRead() {
  const invalidateNotifications = useNotificationInvalidation();
  return useMutation({
    mutationFn: async (id: string) => {
      const data = await gqlRequest<{ markNotificationRead: AppNotification }>(
        `mutation ($id: ID!) {
          markNotificationRead(id: $id) { id type title body entity entityId link readAt createdAt }
        }`,
        { id },
      );
      return data.markNotificationRead;
    },
    onSuccess: invalidateNotifications,
  });
}

export function useMarkAllNotificationsRead() {
  const invalidateNotifications = useNotificationInvalidation();
  return useMutation({
    mutationFn: async () => {
      const data = await gqlRequest<{ markAllNotificationsRead: number }>(
        `mutation { markAllNotificationsRead }`,
      );
      return data.markAllNotificationsRead;
    },
    onSuccess: invalidateNotifications,
  });
}
