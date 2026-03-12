"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as SignalR from "@microsoft/signalr";
import { useSearchParams } from "next/navigation";
import { ConversationList } from "@/components/messages/conversation-list";
import { MessageThread } from "@/components/messages/message-thread";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { appConfig } from "@/lib/config";
import { messagesService } from "@/services/messages-service";
import { useAuthStore } from "@/store/auth-store";
import { useUnreadStore } from "@/store/unread-store";
import type { Conversation, Message } from "@/types/message";

const toTimestamp = (value?: string | null) => (value ? new Date(value).getTime() : 0);

const sortMessages = (items: Message[]) =>
  [...items].sort((left, right) => {
    const createdAtDiff = toTimestamp(left.createdAt) - toTimestamp(right.createdAt);
    return createdAtDiff !== 0 ? createdAtDiff : left.id.localeCompare(right.id);
  });

const sortConversations = (items: Conversation[]) =>
  [...items].sort((left, right) => {
    const updatedAtDiff = toTimestamp(right.lastMessageAt) - toTimestamp(left.lastMessageAt);
    return updatedAtDiff !== 0 ? updatedAtDiff : left.id.localeCompare(right.id);
  });

export default function MessagesPage() {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const accessToken = useAuthStore((state) => state.accessToken);
  const searchParams = useSearchParams();
  const preselectedConversationId = useMemo(() => searchParams.get("conversationId"), [searchParams]);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const setMessagesUnreadCount = useUnreadStore((state) => state.setMessagesUnreadCount);
  const activeConversationId = activeConversation?.id;
  const activeConversationIdRef = useRef<string | null>(null);
  const threadContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId ?? null;
  }, [activeConversationId]);

  const refreshConversations = useCallback(async () => {
    const result = await messagesService.getConversations();
    const items = sortConversations(result.items || []);
    const unreadTotal = items.reduce((sum, conversation) => sum + conversation.unreadCount, 0);

    setConversations(items);
    setMessagesUnreadCount(unreadTotal);
    setActiveConversation((previous) => {
      if (!previous) return previous;
      return items.find((conversation) => conversation.id === previous.id) ?? previous;
    });

    return items;
  }, [setMessagesUnreadCount]);

  useEffect(() => {
    let isCancelled = false;

    const loadConversations = async () => {
      try {
        const items = await refreshConversations();
        if (isCancelled) return;

        if (items.length === 0) {
          setActiveConversation(null);
          return;
        }

        if (preselectedConversationId) {
          const match = items.find((c) => c.id === preselectedConversationId);
          if (match) {
            setActiveConversation(match);
          } else {
            // conversation might exist but not in first page — fetch it directly
            try {
              const conv = await messagesService.getConversation(preselectedConversationId);
              if (isCancelled) return;

              setConversations((previous) => {
                const merged = [conv, ...previous.filter((item) => item.id !== conv.id)];
                return sortConversations(merged);
              });
              setActiveConversation(conv);
            } catch {
              if (items.length > 0) {
                setActiveConversation(items[0]);
              }
            }
          }
        } else if (items.length > 0) {
          setActiveConversation((previous) => previous ?? items[0]);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    void loadConversations();

    return () => {
      isCancelled = true;
    };
  }, [preselectedConversationId, refreshConversations]);

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }

    let isCancelled = false;

    const loadMessages = async () => {
      const result = await messagesService.getMessages(activeConversationId);
      if (isCancelled) return;

      setMessages(sortMessages(result.items || []));
      await messagesService.markConversationRead(activeConversationId);
      await refreshConversations();
    };

    void loadMessages();

    return () => {
      isCancelled = true;
    };
  }, [activeConversationId, refreshConversations]);

  useEffect(() => {
    const container = threadContainerRef.current;
    if (!container) return;

    container.scrollTop = container.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!accessToken) return;

    const connection = new SignalR.HubConnectionBuilder()
      .withUrl(`${appConfig.signalrUrl}/hubs/chat`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect([0, 0, 0, 5000, 5000, 10000])
      .withHubProtocol(new SignalR.JsonHubProtocol())
      .configureLogging(SignalR.LogLevel.Warning)
      .build();

    connection.on("MessageReceived", (incoming: Message) => {
      const isActiveConversation = activeConversationIdRef.current === incoming.conversationId;

      setMessages((previous) => {
        if (!isActiveConversation) {
          return previous;
        }

        const merged = [...previous.filter((item) => item.id !== incoming.id), incoming];
        return sortMessages(merged);
      });

      if (isActiveConversation) {
        void messagesService
          .markConversationRead(incoming.conversationId)
          .then(() => refreshConversations())
          .catch(() => undefined);
        return;
      }

      void refreshConversations();
    });

    void connection.start().catch(() => undefined);

    return () => {
      connection.off("MessageReceived");
      void connection.stop();
    };
  }, [accessToken, refreshConversations]);

  const onSend = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeConversation || !newMessage.trim()) return;

    const message = await messagesService.sendMessage(activeConversation.id, newMessage.trim());
    setMessages((previous) => sortMessages([...previous.filter((item) => item.id !== message.id), message]));
    await refreshConversations();
    setNewMessage("");
  };

  const onDeleteMessage = async (messageId: string) => {
    await messagesService.deleteMessage(messageId);
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    await refreshConversations();
  };

  if (loading) return <LoadingScreen label="Loading chats" />;

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Messages</h1>
        <p className="page-subtitle">Direct conversations with instant updates.</p>
      </section>

      {conversations.length === 0 ? (
        <EmptyState title="No conversations yet" description="Start chatting from a user profile to begin." />
      ) : (
        <section className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="glass-panel flex h-[min(70vh,720px)] flex-col overflow-hidden p-3">
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <ConversationList
                conversations={conversations}
                activeConversationId={activeConversation?.id}
                onSelect={setActiveConversation}
              />
            </div>
          </div>

          <div className="glass-panel flex h-[min(70vh,720px)] flex-col overflow-hidden p-4">
            <div ref={threadContainerRef} className="min-h-0 flex-1 overflow-y-auto pr-1">
              <MessageThread messages={messages} currentUserId={currentUserId} onDeleteMessage={onDeleteMessage} />
            </div>

            <form onSubmit={onSend} className="mt-3 flex gap-2">
              <Input
                value={newMessage}
                onChange={(event) => setNewMessage(event.target.value)}
                placeholder="Write a message"
              />
              <Button type="submit">Send</Button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
