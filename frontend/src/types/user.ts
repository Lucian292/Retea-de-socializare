export interface UserSummary {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  isFollowing: boolean;
  isFollowedBy: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName?: string | null;
  bio?: string | null;
  location?: string | null;
  website?: string | null;
  birthDate?: string | null;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
  isFollowedBy: boolean;
  isBlocked: boolean;
  isBlockedBy: boolean;
  isOwnProfile: boolean;
}

export interface UpdateProfileRequest {
  displayName?: string;
  bio?: string;
  location?: string;
  website?: string;
  birthDate?: string;
  isBirthDatePublic?: boolean;
  isEmailPublic?: boolean;
}
