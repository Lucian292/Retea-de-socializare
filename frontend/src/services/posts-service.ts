import { apiRequest } from "@/services/api-client";
import type { PaginatedResult } from "@/types/common";
import type { Comment, Post, PostVisibility } from "@/types/post";

export const postsService = {
  getFeed: (page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Post>>(`/api/v1/posts/feed?page=${page}&pageSize=${pageSize}`),

  getUserPosts: (userId: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Post>>(
      `/api/v1/posts/user/${userId}?page=${page}&pageSize=${pageSize}`,
      { authenticated: false },
    ),

  getSavedPosts: (page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Post>>(`/api/v1/posts/saved?page=${page}&pageSize=${pageSize}`),

  getPost: (postId: string) => apiRequest<Post>(`/api/v1/posts/${postId}`),

  createPost: (payload: { content?: string; visibility: PostVisibility; mediaFiles?: File[] }) => {
    const formData = new FormData();
    if (payload.content) formData.append("content", payload.content);
    formData.append("visibility", payload.visibility);
    payload.mediaFiles?.forEach((file) => formData.append("mediaFiles", file));

    return apiRequest<Post>("/api/v1/posts", {
      method: "POST",
      body: formData,
    });
  },

  likePost: (postId: string) => apiRequest<void>(`/api/v1/posts/${postId}/like`, { method: "POST" }),
  unlikePost: (postId: string) => apiRequest<void>(`/api/v1/posts/${postId}/like`, { method: "DELETE" }),
  savePost: (postId: string) => apiRequest<void>(`/api/v1/posts/${postId}/save`, { method: "POST" }),
  unsavePost: (postId: string) => apiRequest<void>(`/api/v1/posts/${postId}/save`, { method: "DELETE" }),

  getComments: (postId: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Comment>>(
      `/api/v1/posts/${postId}/comments?page=${page}&pageSize=${pageSize}`,
    ),

  createComment: (postId: string, content: string, parentCommentId?: string) =>
    apiRequest<Comment>(`/api/v1/posts/${postId}/comments`, {
      method: "POST",
      body: { content, parentCommentId: parentCommentId ?? null },
    }),

  searchPosts: (term: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Post>>(
      `/api/v1/search/posts?q=${encodeURIComponent(term)}&page=${page}&pageSize=${pageSize}`,
      { authenticated: false },
    ),

  editPost: (postId: string, payload: { content?: string; visibility: PostVisibility }) =>
    apiRequest<Post>(`/api/v1/posts/${postId}`, {
      method: "PUT",
      body: payload,
    }),

  deletePost: (postId: string) =>
    apiRequest<void>(`/api/v1/posts/${postId}`, { method: "DELETE" }),

  editComment: (commentId: string, content: string) =>
    apiRequest<Comment>(`/api/v1/comments/${commentId}`, {
      method: "PUT",
      body: { content },
    }),

  deleteComment: (commentId: string) =>
    apiRequest<void>(`/api/v1/comments/${commentId}`, { method: "DELETE" }),

  likeComment: (commentId: string) =>
    apiRequest<void>(`/api/v1/comments/${commentId}/like`, { method: "POST" }),

  unlikeComment: (commentId: string) =>
    apiRequest<void>(`/api/v1/comments/${commentId}/like`, { method: "DELETE" }),

  getReplies: (commentId: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Comment>>(
      `/api/v1/comments/${commentId}/replies?page=${page}&pageSize=${pageSize}`,
    ),
};
