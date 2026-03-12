export type PostVisibility = "Public" | "FriendsOnly" | "OnlyMe";
export type MediaType = "Image" | "Video" | "Audio" | "Document";

export interface PostMedia {
  id: string;
  url: string;
  mediaType: MediaType;
  orderIndex: number;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
}

export interface Post {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName?: string | null;
  authorAvatarUrl?: string | null;
  content?: string | null;
  visibility: PostVisibility;
  isEdited: boolean;
  likesCount: number;
  commentsCount: number;
  isLikedByCurrentUser: boolean;
  isSavedByCurrentUser: boolean;
  isOwnPost: boolean;
  media: PostMedia[];
  createdAt: string;
  updatedAt?: string | null;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName?: string | null;
  authorAvatarUrl?: string | null;
  content: string;
  isEdited: boolean;
  likesCount: number;
  isLikedByCurrentUser: boolean;
  isOwnComment: boolean;
  parentCommentId?: string | null;
  repliesCount: number;
  createdAt: string;
  updatedAt?: string | null;
}

export interface CreatePostRequest {
  content?: string;
  visibility: PostVisibility;
}
