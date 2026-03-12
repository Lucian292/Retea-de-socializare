export type NotificationType =
  | "NewFollower"
  | "FriendRequest"
  | "FriendRequestAccepted"
  | "PostLike"
  | "PostComment"
  | "CommentLike"
  | "CommentReply"
  | "MessageReceived"
  | "StoryMention"
  | "System";

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  actorId?: string | null;
  actorUsername?: string | null;
  actorAvatarUrl?: string | null;
  referenceId?: string | null;
  referenceType?: string | null;
  isRead: boolean;
  createdAt: string;
}
