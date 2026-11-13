"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMe } from "@/hooks/auth/useMe";
import { HR_ROLES } from "@/lib/roles";
import { notificationDestination } from "@/lib/notification-destination";
import {
  useMarkAllNotificationsRead,
  useNotifications,
  useUnreadNotificationCount,
  type AppNotification,
} from "@/hooks/useNotifications";
import { LeaveNotificationReviewDialog } from "./LeaveNotificationReviewDialog";
import { NotificationList } from "./NotificationList";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedLeaveNotification, setSelectedLeaveNotification] = useState<AppNotification | null>(null);
  const router = useRouter();
  const { data: me } = useMe();
  const unreadCount = useUnreadNotificationCount();
  const pageSize = 20;
  const notifications = useNotifications({ page, pageSize }, open);
  const markAllRead = useMarkAllNotificationsRead();
  const count = unreadCount.data ?? 0;
  const canReviewLeave = Boolean(me && (HR_ROLES.includes(me.role) || me.role === "MANAGER"));

  function openNotification(notification: AppNotification) {
    if (
      notification.type === "LEAVE_REQUESTED" &&
      notification.entity === "LeaveRequest" &&
      canReviewLeave
    ) {
      setSelectedLeaveNotification(notification);
      setOpen(false);
      return;
    }
    router.push(notificationDestination(notification));
    setOpen(false);
  }

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen) setPage(1);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
            title="Notifications"
            className="relative text-white hover:bg-white/10 hover:text-white"
          >
            <Bell className="size-5" />
            {count > 0 && (
              <Badge
                aria-hidden="true"
                className="absolute -right-1 -top-1 min-w-5 justify-center border-0 bg-[#ffcf69] px-1 text-[10px] leading-4 text-[#1b2b35]"
              >
                {count > 99 ? "99+" : count}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="w-[min(25rem,calc(100vw-1rem))] overflow-hidden p-0"
        >
          <NotificationList
            items={notifications.data?.items ?? []}
            unreadCount={count}
            isLoading={notifications.isLoading}
            isError={notifications.isError}
            countError={unreadCount.isError}
            isMarkingAllRead={markAllRead.isPending}
            markAllError={markAllRead.isError}
            onMarkAllRead={() => markAllRead.mutate()}
            onRetry={() => void notifications.refetch()}
            page={notifications.data?.page ?? page}
            pageSize={pageSize}
            total={notifications.data?.total ?? 0}
            onPageChange={setPage}
            onOpenNotification={openNotification}
          />
        </PopoverContent>
      </Popover>
      <LeaveNotificationReviewDialog
        notification={selectedLeaveNotification}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelectedLeaveNotification(null);
        }}
      />
    </>
  );
}
