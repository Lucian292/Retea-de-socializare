import { apiRequest } from "@/services/api-client";
import type { PaginatedResult } from "@/types/common";
import type { UpdateProfileRequest, UserProfile, UserSummary } from "@/types/user";

export const usersService = {
  getMe: () => apiRequest<UserProfile>("/api/v1/users/me"),

  getProfileByUsername: (username: string) =>
    apiRequest<UserProfile>(`/api/v1/users/${encodeURIComponent(username)}`),

  updateProfile: (payload: UpdateProfileRequest) =>
    apiRequest<void>("/api/v1/users/me/profile", {
      method: "PUT",
      body: payload,
    }),

  updateAvatar: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<string>("/api/v1/users/me/avatar", {
      method: "POST",
      body: formData,
    });
  },

  updateCover: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<string>("/api/v1/users/me/cover", {
      method: "POST",
      body: formData,
    });
  },

  followUser: (userId: string) =>
    apiRequest<void>(`/api/v1/users/${userId}/follow`, {
      method: "POST",
    }),

  unfollowUser: (userId: string) =>
    apiRequest<void>(`/api/v1/users/${userId}/follow`, {
      method: "DELETE",
    }),

  searchUsers: (term: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<UserSummary>>(
      `/api/v1/search/users?q=${encodeURIComponent(term)}&page=${page}&pageSize=${pageSize}`,
    ),

  getFollowers: (userId: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<UserSummary>>(
      `/api/v1/users/${userId}/followers?page=${page}&pageSize=${pageSize}`,
    ),

  getFollowing: (userId: string, page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<UserSummary>>(
      `/api/v1/users/${userId}/following?page=${page}&pageSize=${pageSize}`,
    ),

  blockUser: (userId: string) =>
    apiRequest<void>(`/api/v1/users/${userId}/block`, {
      method: "POST",
    }),

  unblockUser: (userId: string) =>
    apiRequest<void>(`/api/v1/users/${userId}/block`, {
      method: "DELETE",
    }),
};
