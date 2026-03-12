"use client";

import { BellRing } from "lucide-react";
import type { Notification } from "@/types/notification";
import { toRelativeTime } from "@/lib/utils";

interface NotificationsPanelProps {
  items: Notification[];
  onOpen: (notification: Notification) => void;
}

export function NotificationsPanel({ items, onOpen }: NotificationsPanelProps) {
  return (
    <div className="space-y-2">
      {items.map((notification) => (
        <button
          key={notification.id}
          type="button"
          onClick={() => onOpen(notification)}
          className={`glass-panel w-full p-4 text-left transition ${notification.isRead ? "opacity-85" : "ring-1 ring-[var(--accent)]/30"}`}
        >
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-[var(--panel)] p-2 text-[var(--accent)]">
              <BellRing size={16} />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--foreground)]">{notification.message}</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">{toRelativeTime(notification.createdAt)}</p>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
