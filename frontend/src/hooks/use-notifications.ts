import { useEffect } from "react";
import * as SignalR from "@microsoft/signalr";
import { appConfig } from "@/lib/config";
import { messagesService } from "@/services/messages-service";
import { notificationsService } from "@/services/notifications-service";
import { useAuthStore } from "@/store/auth-store";
import { useToastStore } from "@/store/toast-store";
import { useUnreadStore } from "@/store/unread-store";

const toToastType = (value?: string): "success" | "error" | "info" => {
  if (!value) return "info";
  const normalized = value.toLowerCase();
  if (normalized.includes("error") || normalized.includes("fail")) return "error";
  if (normalized.includes("success")) return "success";
  return "info";
};

const fetchMessagesUnreadCount = async () => {
  let page = 1;
  let totalPages = 1;
  let totalUnread = 0;

  do {
    const result = await messagesService.getConversations(page, 50);
    totalUnread += (result.items || []).reduce((sum, conversation) => sum + conversation.unreadCount, 0);
    totalPages = Math.max(1, result.totalPages || 1);
    page += 1;
  } while (page <= totalPages);

  return totalUnread;
};

export function useNotifications() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const pushToast = useToastStore((state) => state.push);
  const setMessagesUnreadCount = useUnreadStore((state) => state.setMessagesUnreadCount);
  const setNotificationsUnreadCount = useUnreadStore((state) => state.setNotificationsUnreadCount);
  const resetUnreadCounts = useUnreadStore((state) => state.resetUnreadCounts);

  useEffect(() => {
    if (!accessToken) {
      resetUnreadCounts();
      return;
    }

    let disposed = false;
    let connection: SignalR.HubConnection | null = null;

    const syncUnreadCounts = async () => {
      try {
        const [notificationsUnread, messagesUnread] = await Promise.all([
          notificationsService.getUnreadCount(),
          fetchMessagesUnreadCount(),
        ]);

        if (disposed) return;
        setNotificationsUnreadCount(notificationsUnread || 0);
        setMessagesUnreadCount(messagesUnread || 0);
      } catch {
        // Ignore temporary sync failures. Counts will resync on reconnect/event.
      }
    };

    const start = async () => {
      await syncUnreadCounts();
      if (disposed) return;

      const nextConnection = new SignalR.HubConnectionBuilder()
        .withUrl(`${appConfig.signalrUrl}/hubs/notifications`, {
          accessTokenFactory: () => accessToken,
        })
        .withAutomaticReconnect([0, 0, 0, 5000, 5000, 10000])
        .withHubProtocol(new SignalR.JsonHubProtocol())
        .configureLogging(SignalR.LogLevel.Warning)
        .build();

      nextConnection.on("Notify", (notification: { id: string; title: string; message: string; type: string }) => {
        const type = notification?.type || "";

        if (type === "MessageReceived") {
          // Re-fetch the real total so this hub and ChatHub can't double-count.
          void fetchMessagesUnreadCount()
            .then((count) => setMessagesUnreadCount(count))
            .catch(() => undefined);
          return;
        }

        // Server-side count is source-of-truth and avoids local race double increments.
        void notificationsService
          .getUnreadCount()
          .then((count) => setNotificationsUnreadCount(count || 0))
          .catch(() => undefined);
        pushToast(notification.message, toToastType(type));
      });

      nextConnection.on("NotificationRead", () => {
        void notificationsService
          .getUnreadCount()
          .then((count) => setNotificationsUnreadCount(count || 0))
          .catch(() => undefined);
      });

      nextConnection.on("AllNotificationsRead", () => {
        setNotificationsUnreadCount(0);
      });

      nextConnection.on("Error", (error: string) => {
        pushToast(error, "error");
      });

      nextConnection.onreconnected(() => {
        void syncUnreadCounts();
      });

      try {
        await nextConnection.start();
        if (disposed) {
          nextConnection.off("Notify");
          nextConnection.off("NotificationRead");
          nextConnection.off("AllNotificationsRead");
          nextConnection.off("Error");
          void nextConnection.stop();
          return;
        }
        connection = nextConnection;
      } catch {
        // Let automatic reconnect handle transient startup errors.
      }
    };

    void start();

    return () => {
      disposed = true;
      if (connection) {
        connection.off("Notify");
        connection.off("NotificationRead");
        connection.off("AllNotificationsRead");
        connection.off("Error");
        void connection.stop();
      }
    };
  }, [
    accessToken,
    pushToast,
    resetUnreadCounts,
    setMessagesUnreadCount,
    setNotificationsUnreadCount,
  ]);
}
