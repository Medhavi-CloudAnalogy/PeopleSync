import { describe, expect, it } from "vitest";
import { notificationDestination } from "@/lib/notification-destination";
import type { AppNotification } from "@/hooks/useNotifications";

const notification = (overrides: Partial<AppNotification>): AppNotification => ({
  id: "n1", type: "LEAVE_REJECTED", title: "", body: "", entity: "", entityId: "",
  link: "/original", readAt: null, createdAt: "", ...overrides,
});

describe("notification destinations", () => {
  it("repairs old regularization reviewer links, including cancellations", () => {
    expect(notificationDestination(notification({ type: "REGULARIZATION_REQUESTED", entity: "RegularizationRequest", link: "/me/attendance/logs" }))).toBe("/attendance/regularizations");
    expect(notificationDestination(notification({ type: "REGULARIZATION_CANCELLED", entity: "RegularizationRequest", link: "/me/attendance/logs" }))).toBe("/attendance/regularizations?status=CANCELLED");
  });

  it("repairs old timesheet submission links but leaves decisions untouched", () => {
    expect(notificationDestination(notification({ type: "TIMESHEET_SUBMITTED", entity: "Timesheet", link: "/me/timesheet/all-timesheets" }))).toBe("/timesheets/queue");
    expect(notificationDestination(notification({ type: "TIMESHEET_REJECTED", entity: "Timesheet" }))).toBe("/original");
  });
});
