import { apiRequest } from "@/services/api-client";
import type { Conversation, Message } from "@/types/message";
import type { PaginatedResult } from "@/types/common";

export const messagesService = {
  getConversations: (page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Conversation>>(
      `/api/v1/messages/conversations?page=${page}&pageSize=${pageSize}`,
    ),

  startConversation: (otherUserId: string) =>
    apiRequest<Conversation>("/api/v1/messages/conversations/direct", {
      method: "POST",
      body: { otherUserId },
    }),

  getMessages: (conversationId: string, page = 1, pageSize = 30) =>
    apiRequest<PaginatedResult<Message>>(
      `/api/v1/messages/conversations/${conversationId}/messages?page=${page}&pageSize=${pageSize}`,
    ),

  sendMessage: (conversationId: string, content: string) =>
    apiRequest<Message>(`/api/v1/messages/conversations/${conversationId}/messages`, {
      method: "POST",
      body: { content },
    }),

  getConversation: (conversationId: string) =>
    apiRequest<Conversation>(`/api/v1/messages/conversations/${conversationId}`),

  markConversationRead: (conversationId: string) =>
    apiRequest<void>(`/api/v1/messages/conversations/${conversationId}/read`, {
      method: "POST",
    }),

  deleteMessage: (messageId: string) =>
    apiRequest<void>(`/api/v1/messages/messages/${messageId}`, {
      method: "DELETE",
    }),
};
