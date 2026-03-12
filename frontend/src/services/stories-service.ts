import { apiRequest } from "@/services/api-client";
import type { Story, StoryGroup } from "@/types/story";

export const storiesService = {
  getFeed: () => apiRequest<StoryGroup[]>("/api/v1/stories/feed"),

  getUserStories: (userId: string) =>
    apiRequest<Story[]>(`/api/v1/stories/user/${userId}`, {
      authenticated: false,
    }),

  createStory: (text?: string, mediaFile?: File) => {
    const formData = new FormData();
    if (text) formData.append("text", text);
    if (mediaFile) formData.append("mediaFile", mediaFile);

    return apiRequest<Story>("/api/v1/stories", {
      method: "POST",
      body: formData,
    });
  },

  viewStory: (storyId: string) =>
    apiRequest<void>(`/api/v1/stories/${storyId}/view`, {
      method: "POST",
    }),

  deleteStory: (storyId: string) =>
    apiRequest<void>(`/api/v1/stories/${storyId}`, {
      method: "DELETE",
    }),
};
