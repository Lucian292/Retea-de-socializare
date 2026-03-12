"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { NotificationsPanel } from "@/components/notifications/notifications-panel";
import { notificationsService } from "@/services/notifications-service";
import { useUnreadStore } from "@/store/unread-store";
import type { Notification } from "@/types/notification";

function getNotificationUrl(notification: Notification): string | null {
  const { type, referenceId, referenceType, actorUsername } = notification;
  if (type === "PostComment" && referenceId && referenceType === "Post") {
    return `/posts/${referenceId}#comments`;
  }
  if ((type === "NewFollower" || type === "FriendRequest" || type === "FriendRequestAccepted") && actorUsername) {
    return `/profile/${actorUsername}`;
  }
  if ((type === "PostLike") && referenceId && referenceType === "Post") {
    return `/posts/${referenceId}`;
  }
  return null;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const setNotificationsUnreadCount = useUnreadStore((state) => state.setNotificationsUnreadCount);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      try {
        const [result, unreadCount] = await Promise.all([
          notificationsService.getNotifications(),
          notificationsService.getUnreadCount(),
        ]);
        // Messages are tracked via the badge only — exclude them from this page.
        setNotifications((result.items || []).filter((n) => n.type !== "MessageReceived"));
        setNotificationsUnreadCount(unreadCount || 0);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [setNotificationsUnreadCount]);

  const markOne = async (notification: Notification) => {
    await notificationsService.markAsRead(notification.id);
    setNotifications((prev) =>
      prev.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item)),
    );
    const unreadCount = await notificationsService.getUnreadCount();
    setNotificationsUnreadCount(unreadCount || 0);

    const url = getNotificationUrl(notification);
    if (url) router.push(url);
  };

  const markAll = async () => {
    await notificationsService.markAllAsRead();
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setNotificationsUnreadCount(0);
  };

  if (loading) return <LoadingScreen label="Loading notifications" />;

  return (
    <>
      <section className="glass-panel p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">Everything that needs your attention in one place.</p>
          </div>
          <Button variant="ghost" onClick={() => void markAll()}>
            Mark all read
          </Button>
        </div>
      </section>

      {notifications.length === 0 ? (
        <EmptyState title="All clear" description="No notifications yet. New activity will show up here." />
      ) : (
        <NotificationsPanel items={notifications} onOpen={(notification) => void markOne(notification)} />
      )}
    </>
  );
}
