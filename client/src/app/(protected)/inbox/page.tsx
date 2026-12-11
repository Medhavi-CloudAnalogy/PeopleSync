"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, Bell, Inbox } from "lucide-react";
import { NotificationList } from "@/components/notifications/NotificationList";
import { LeaveNotificationReviewDialog } from "@/components/notifications/LeaveNotificationReviewDialog";
import { ObjectiveApprovalQueue } from "@/components/performance/ObjectiveApprovalQueue";
import { HR_ROLES } from "@/lib/roles";
import { notificationDestination } from "@/lib/notification-destination";
import { useMe } from "@/hooks/auth/useMe";
import {
  useMarkAllNotificationsRead,
  useNotifications,
  useUnreadNotificationCount,
  type AppNotification,
} from "@/hooks/useNotifications";

const inboxTabs = [
  { id: "action", label: "Take Action", icon: Inbox },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "archive", label: "Archive", icon: Archive },
] as const;

type InboxTab = (typeof inboxTabs)[number]["id"];

const emptyStates: Record<InboxTab, { title: string; description: string }> = {
  action: {
    title: "You're all caught up",
    description: "Items that need your attention will appear here.",
  },
  notifications: {
    title: "No notifications yet",
    description: "When there's something new to share, you'll find it here.",
  },
  archive: {
    title: "Your archive is empty",
    description: "Items you archive will be kept here for easy access.",
  },
};

export default function InboxPage() {
  const [activeTab, setActiveTab] = useState<InboxTab>("action");
  const [page, setPage] = useState(1);
  const [selectedLeaveNotification, setSelectedLeaveNotification] = useState<AppNotification | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: me } = useMe();
  const pageSize = 20;
  const notificationCount = useUnreadNotificationCount();
  const notifications = useNotifications({ page, pageSize }, activeTab === "notifications");
  const markAllRead = useMarkAllNotificationsRead();
  const canReviewLeave = Boolean(me && (HR_ROLES.includes(me.role) || me.role === "MANAGER"));
  const canReviewObjectives = Boolean(me && (HR_ROLES.includes(me.role) || me.role === "MANAGER"));
  const activeTabConfig = inboxTabs.find((tab) => tab.id === activeTab)!;
  const EmptyIcon = activeTabConfig.icon;
  const emptyState = emptyStates[activeTab];

  // Sync the tab when the ?tab= param changes, by adjusting state during render
  // (avoids setState inside an effect).
  const tabParam = searchParams.get("tab");
  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    if (tabParam === "action") setActiveTab("action");
  }

  function openNotification(notification: AppNotification) {
    if (
      notification.type === "LEAVE_REQUESTED" &&
      notification.entity === "LeaveRequest" &&
      canReviewLeave
    ) {
      setSelectedLeaveNotification(notification);
      return;
    }
    router.push(notificationDestination(notification));
  }

  return (
    <section className="min-h-full">
      <nav aria-label="Inbox sections" className="border-b border-[#29404f] bg-[#091d2b]">
        <div role="tablist" className="flex min-h-[62px] items-stretch gap-1 overflow-x-auto px-2 sm:px-6">
          {inboxTabs.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`inbox-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="inbox-tabpanel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const direction = event.key === "ArrowRight" ? 1 : -1;
                  const currentIndex = inboxTabs.findIndex((item) => item.id === tab.id);
                  const nextTab = inboxTabs[(currentIndex + direction + inboxTabs.length) % inboxTabs.length];
                  setActiveTab(nextTab.id);
                  document.getElementById(`inbox-tab-${nextTab.id}`)?.focus();
                }}
                className={`relative shrink-0 px-4 text-sm font-medium uppercase tracking-wide transition-colors sm:px-6 ${
                  isActive ? "text-[#d9e1eb]" : "text-[#aebdca] hover:text-white"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[10px] border-b-[10px] border-x-transparent border-b-[#7854c8]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div
        id="inbox-tabpanel"
        role="tabpanel"
        aria-labelledby={`inbox-tab-${activeTab}`}
        className={`mx-auto w-full px-4 py-8 sm:px-6 lg:px-8 ${
          activeTab === "notifications"
            ? "max-w-4xl"
            : activeTab === "action" && canReviewObjectives
              ? "max-w-7xl items-start"
            : "flex min-h-[min(60vh,520px)] max-w-7xl items-center justify-center py-12"
        }`}
      >
        {activeTab === "notifications" ? (
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <NotificationList
              items={notifications.data?.items ?? []}
              unreadCount={notificationCount.data ?? 0}
              isLoading={notifications.isLoading}
              isError={notifications.isError}
              countError={notificationCount.isError}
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
          </div>
        ) : activeTab === "action" && canReviewObjectives ? (
          <ObjectiveApprovalQueue enabled={canReviewObjectives} />
        ) : (
          <div className="flex max-w-md flex-col items-center text-center">
            <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <EmptyIcon aria-hidden="true" className="size-7" strokeWidth={1.7} />
            </div>
            <h1 className="text-xl font-semibold text-foreground">{emptyState.title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{emptyState.description}</p>
          </div>
        )}
      </div>
      <LeaveNotificationReviewDialog
        notification={selectedLeaveNotification}
        onOpenChange={(open) => {
          if (!open) setSelectedLeaveNotification(null);
        }}
      />
    </section>
  );
}
