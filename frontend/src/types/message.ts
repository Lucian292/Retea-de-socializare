export interface ConversationParticipant {
  userId: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  isOnline: boolean;
  lastSeenAt?: string | null;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderUsername: string;
  senderAvatarUrl?: string | null;
  content: string;
  mediaUrl?: string | null;
  isEdited: boolean;
  isRead: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  groupName?: string | null;
  groupAvatarUrl?: string | null;
  lastMessage?: Message | null;
  unreadCount: number;
  participants: ConversationParticipant[];
  lastMessageAt?: string | null;
}
