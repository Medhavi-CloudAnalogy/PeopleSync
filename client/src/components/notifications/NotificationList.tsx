"use client";

import { Bell, CheckCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { AppNotification } from "@/hooks/useNotifications";
import { NotificationItem } from "./NotificationItem";

export function NotificationList({
  items,
  unreadCount,
  isLoading,
  isError,
  countError,
  isMarkingAllRead,
  markAllError,
  onMarkAllRead,
  onRetry,
  page,
  pageSize,
  total,
  onPageChange,
  onOpenNotification,
}: {
  items: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  isError: boolean;
  countError: boolean;
  isMarkingAllRead: boolean;
  markAllError: boolean;
  onMarkAllRead: () => void;
  onRetry: () => void;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onOpenNotification?: (notification: AppNotification) => void;
}) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-sm font-semibold">Notifications</h2>
          <Badge variant="secondary">{unreadCount} unread</Badge>
        </div>
        {unreadCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isMarkingAllRead}
            onClick={onMarkAllRead}
            className="shrink-0"
          >
            <CheckCheck aria-hidden="true" />
            Mark all as read
          </Button>
        )}
      </div>
      <Separator />
      {countError && (
        <p role="alert" className="px-4 py-2 text-xs text-destructive">
          Unread count could not be refreshed.
        </p>
      )}
      {markAllError && (
        <p role="alert" className="px-4 py-2 text-xs text-destructive">
          Notifications could not be marked as read. Please try again.
        </p>
      )}
      {isError ? (
        <div className="flex min-h-44 flex-col items-center justify-center gap-2 px-6 text-center">
          <p role="alert" className="text-sm text-destructive">
            Notifications could not be loaded.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : isLoading ? (
        <div aria-label="Loading notifications" className="space-y-4 p-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex gap-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2 py-1">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Bell aria-hidden="true" className="size-5" />
          </span>
          <p className="text-sm font-medium">You&apos;re all caught up</p>
          <p className="mt-1 text-xs text-muted-foreground">New notifications will appear here.</p>
        </div>
      ) : (
        <ScrollArea className="h-[min(60vh,440px)]">
          <div className="divide-y divide-border">
            {items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onOpen={onOpenNotification}
              />
            ))}
          </div>
        </ScrollArea>
      )}
      {!isError && total > pageSize && (
        <>
          <Separator />
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-xs text-muted-foreground">
              {Math.min((page - 1) * pageSize + 1, total)}-{Math.min(page * pageSize, total)} of {total}
            </p>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Previous notifications"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Next notifications"
                disabled={page * pageSize >= total}
                onClick={() => onPageChange(page + 1)}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
