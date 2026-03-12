import { create } from "zustand";

interface UnreadState {
  messagesUnreadCount: number;
  notificationsUnreadCount: number;
  setMessagesUnreadCount: (count: number) => void;
  setNotificationsUnreadCount: (count: number) => void;
  incrementMessagesUnread: (value?: number) => void;
  incrementNotificationsUnread: (value?: number) => void;
  resetUnreadCounts: () => void;
}

const clamp = (value: number) => Math.max(0, value);

export const useUnreadStore = create<UnreadState>((set) => ({
  messagesUnreadCount: 0,
  notificationsUnreadCount: 0,
  setMessagesUnreadCount: (count) => set({ messagesUnreadCount: clamp(count) }),
  setNotificationsUnreadCount: (count) => set({ notificationsUnreadCount: clamp(count) }),
  incrementMessagesUnread: (value = 1) =>
    set((state) => ({ messagesUnreadCount: clamp(state.messagesUnreadCount + value) })),
  incrementNotificationsUnread: (value = 1) =>
    set((state) => ({ notificationsUnreadCount: clamp(state.notificationsUnreadCount + value) })),
  resetUnreadCounts: () => set({ messagesUnreadCount: 0, notificationsUnreadCount: 0 }),
}));
