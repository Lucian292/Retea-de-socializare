import type { Conversation } from "@/types/message";
import { cn, toRelativeTime } from "@/lib/utils";

interface ConversationListProps {
  conversations: Conversation[];
  activeConversationId?: string;
  onSelect: (conversation: Conversation) => void;
}

export function ConversationList({
  conversations,
  activeConversationId,
  onSelect,
}: ConversationListProps) {
  return (
    <div className="space-y-2">
      {conversations.map((conversation) => {
        const isActive = activeConversationId === conversation.id;
        const title =
          conversation.groupName ||
          conversation.participants.map((participant) => participant.displayName || participant.username).join(", ");

        return (
          <button
            type="button"
            key={conversation.id}
            onClick={() => onSelect(conversation)}
            className={cn(
              "w-full rounded-xl border px-3 py-3 text-left transition",
              isActive
                ? "border-[var(--accent)] bg-blue-50"
                : "border-[var(--border)] bg-white hover:bg-[var(--panel)]",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-[var(--foreground)]">{title}</p>
              <div className="flex items-center gap-2">
                {conversation.unreadCount > 0 ? (
                  <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                  </span>
                ) : null}
                {conversation.lastMessageAt ? (
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {toRelativeTime(conversation.lastMessageAt)}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="mt-1 truncate text-xs text-[var(--muted-foreground)]">
              {conversation.lastMessage?.content || "No messages yet"}
            </p>
          </button>
        );
      })}
    </div>
  );
}
