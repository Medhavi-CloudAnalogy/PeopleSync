"use client";

import { useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  CheckCheck,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Clock3,
  FolderKanban,
  Target,
  Ticket,
} from "lucide-react";
import type { AppNotification, NotificationType } from "@/hooks/useNotifications";
import { useMarkNotificationRead } from "@/hooks/useNotifications";
import { notificationDestination } from "@/lib/notification-destination";

const typeIcons: Record<NotificationType, typeof Bell> = {
  LEAVE_REQUESTED: CalendarDays,
  LEAVE_APPROVED: CircleCheck,
  LEAVE_REJECTED: CircleX,
  LEAVE_CANCELLED: CalendarDays,
  REGULARIZATION_REQUESTED: Clock3,
  REGULARIZATION_APPROVED: CheckCheck,
  REGULARIZATION_REJECTED: CircleX,
  REGULARIZATION_CANCELLED: Clock3,
  TIMESHEET_SUBMITTED: ClipboardCheck,
  TIMESHEET_APPROVED: CheckCheck,
  TIMESHEET_REJECTED: CircleX,
  PROJECT_ASSIGNED: FolderKanban,
  PROJECT_ROLE_CHANGED: FolderKanban,
  PROJECT_REMOVED: FolderKanban,
  TICKET_RAISED: Ticket,
  OBJECTIVE_APPROVAL_REQUESTED: Target,
  OBJECTIVE_CHANGE_REQUESTED: Target,
  OBJECTIVE_ASSIGNED: Target,
  OBJECTIVE_REVIEWED: Target,
};

function relativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return value;

  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, divisor] of units) {
    if (Math.abs(seconds) >= divisor) return formatter.format(Math.round(seconds / divisor), unit);
  }
  return formatter.format(seconds, "second");
}

export function NotificationItem({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen?: (notification: AppNotification) => void;
}) {
  const router = useRouter();
  const markRead = useMarkNotificationRead();
  const [actionError, setActionError] = useState<string | null>(null);
  const Icon = typeIcons[notification.type] ?? Bell;
  const isUnread = notification.readAt === null;

  async function handleOpen(event: MouseEvent<HTMLAnchorElement>) {
    if (!isUnread && !onOpen) return;
    event.preventDefault();
    setActionError(null);
    try {
      if (isUnread) await markRead.mutateAsync(notification.id);
      if (onOpen) onOpen(notification);
      else router.push(notificationDestination(notification));
    } catch {
      setActionError("This notification could not be marked as read. Please try again.");
    }
  }

  return (
    <div>
      <a
        href={notificationDestination(notification)}
        onClick={(event) => void handleOpen(event)}
        aria-label={`${notification.title}${isUnread ? ", unread" : ""}`}
        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
          isUnread ? "bg-primary/[0.04]" : ""
        }`}
      >
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-3">
            <span className="text-sm font-semibold text-foreground">{notification.title}</span>
            {isUnread && (
              <span
                aria-label="Unread"
                className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
              />
            )}
          </span>
          <span className="mt-1 block text-sm leading-5 text-muted-foreground">{notification.body}</span>
          <time
            dateTime={notification.createdAt}
            title={new Date(notification.createdAt).toLocaleString()}
            className="mt-1.5 block text-xs text-muted-foreground"
          >
            {relativeTime(notification.createdAt)}
          </time>
        </span>
      </a>
      {actionError && (
        <p role="alert" className="px-4 pb-2 text-xs text-destructive">
          {actionError}
        </p>
      )}
    </div>
  );
}
