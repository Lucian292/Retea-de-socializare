import type { Message } from "@/types/message";
import { toRelativeTime } from "@/lib/utils";

interface MessageThreadProps {
  messages: Message[];
  currentUserId?: string;
  onDeleteMessage?: (messageId: string) => Promise<void>;
}

export function MessageThread({ messages, currentUserId, onDeleteMessage }: MessageThreadProps) {
  return (
    <div className="space-y-2">
      {messages.map((message) => {
        const isMine = message.senderId === currentUserId;
        return (
          <div key={message.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
            <div
              className={`group relative max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                isMine ? "bg-[var(--accent)] text-white" : "bg-white text-[var(--foreground)]"
              }`}
            >
              <p>{message.content}</p>
              <p className={`mt-1 text-[10px] ${isMine ? "text-white/80" : "text-[var(--muted-foreground)]"}`}>
                {toRelativeTime(message.createdAt)}
              </p>
              {isMine && onDeleteMessage ? (
                <button
                  type="button"
                  onClick={() => void onDeleteMessage(message.id)}
                  className="absolute -top-2 right-1 hidden rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-red-500 shadow group-hover:block"
                  aria-label="Delete message"
                >
                  ✕
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
