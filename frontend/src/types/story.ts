import type { MediaType } from "@/types/post";

export interface StoryMedia {
  id: string;
  url: string;
  mediaType: MediaType;
}

export interface Story {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName?: string | null;
  authorAvatarUrl?: string | null;
  text?: string | null;
  media: StoryMedia[];
  expiresAt: string;
  viewsCount: number;
  isViewedByCurrentUser: boolean;
  isOwnStory: boolean;
  createdAt: string;
}

export interface StoryGroup {
  authorId: string;
  authorUsername: string;
  authorAvatarUrl?: string | null;
  hasUnviewedStories: boolean;
  stories: Story[];
}
