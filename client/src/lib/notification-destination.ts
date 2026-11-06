import type { AppNotification } from "@/hooks/useNotifications";

export function notificationDestination(notification: AppNotification) {
  if (notification.entity === "RegularizationRequest") {
    if (notification.type === "REGULARIZATION_REQUESTED") return "/attendance/regularizations";
    if (notification.type === "REGULARIZATION_CANCELLED") return "/attendance/regularizations?status=CANCELLED";
  }
  if (notification.type === "TIMESHEET_SUBMITTED" && notification.entity === "Timesheet") {
    return "/timesheets/queue";
  }
  return notification.link;
}
