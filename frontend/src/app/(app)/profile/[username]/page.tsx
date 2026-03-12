"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MediaUploader } from "@/components/forms/media-uploader";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { PostCard } from "@/components/posts/post-card";
import { ProfileHeader } from "@/components/profile/profile-header";
import { Button } from "@/components/ui/button";
import { normalizeMediaUrl } from "@/lib/utils";
import { messagesService } from "@/services/messages-service";
import { postsService } from "@/services/posts-service";
import { usersService } from "@/services/users-service";
import { useAuthStore } from "@/store/auth-store";
import { useToastStore } from "@/store/toast-store";
import type { Post } from "@/types/post";
import type { UserProfile } from "@/types/user";

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const username = useMemo(() => params.username, [params.username]);
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.user);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMutatingRelationship, setIsMutatingRelationship] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [isUploadingGalleryPhoto, setIsUploadingGalleryPhoto] = useState(false);
  const pushToast = useToastStore((state) => state.push);

  const isOwnProfile = useMemo(() => {
    if (!profile) return false;
    if (profile.isOwnProfile) return true;
    if (!currentUser) return false;

    return profile.id === currentUser.id || profile.username.toLowerCase() === currentUser.username.toLowerCase();
  }, [profile, currentUser]);

  const photoPosts = useMemo(
    () => posts.filter((post) => post.media.some((media) => media.mediaType === "Image")),
    [posts],
  );

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const profileResult = await usersService.getProfileByUsername(username);
        setProfile(profileResult);

        const postsResult = await postsService.getUserPosts(profileResult.id);
        setPosts(postsResult.items || []);
      } finally {
        setLoading(false);
      }
    };

    void loadProfile();
  }, [username]);

  const toggleFollow = async () => {
    if (!profile || isOwnProfile || profile.isBlocked || profile.isBlockedBy || isMutatingRelationship) return;

    setIsMutatingRelationship(true);
    try {
      if (profile.isFollowing) {
        await usersService.unfollowUser(profile.id);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: false,
                followersCount: Math.max(0, prev.followersCount - 1),
              }
            : prev,
        );
        return;
      }

      await usersService.followUser(profile.id);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: true,
              followersCount: prev.followersCount + 1,
            }
          : prev,
      );
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to update follow state", "error");
    } finally {
      setIsMutatingRelationship(false);
    }
  };

  const toggleBlock = async () => {
    if (!profile || isOwnProfile || isMutatingRelationship) return;

    setIsMutatingRelationship(true);
    try {
      if (profile.isBlocked) {
        await usersService.unblockUser(profile.id);
        setProfile((prev) => (prev ? { ...prev, isBlocked: false } : prev));
        pushToast("User unblocked", "success");
        return;
      }

      await usersService.blockUser(profile.id);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              isBlocked: true,
              isFollowing: false,
              followersCount: prev.isFollowing ? Math.max(0, prev.followersCount - 1) : prev.followersCount,
            }
          : prev,
      );
      pushToast("User blocked", "success");
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to update block state", "error");
    } finally {
      setIsMutatingRelationship(false);
    }
  };

  const likePost = async (post: Post) => {
    if (post.isLikedByCurrentUser) {
      await postsService.unlikePost(post.id);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? { ...item, isLikedByCurrentUser: false, likesCount: Math.max(0, item.likesCount - 1) }
            : item,
        ),
      );
      return;
    }

    await postsService.likePost(post.id);
    setPosts((prev) =>
      prev.map((item) => (item.id === post.id ? { ...item, isLikedByCurrentUser: true, likesCount: item.likesCount + 1 } : item)),
    );
  };

  const savePost = async (post: Post) => {
    if (post.isSavedByCurrentUser) {
      await postsService.unsavePost(post.id);
      setPosts((prev) =>
        prev.map((item) => (item.id === post.id ? { ...item, isSavedByCurrentUser: false } : item)),
      );
      return;
    }

    await postsService.savePost(post.id);
    setPosts((prev) =>
      prev.map((item) => (item.id === post.id ? { ...item, isSavedByCurrentUser: true } : item)),
    );
  };

  const refreshPosts = async () => {
    if (!profile) return;
    const postsResult = await postsService.getUserPosts(profile.id);
    setPosts(postsResult.items || []);
  };

  const deletePost = async (postId: string) => {
    await postsService.deletePost(postId);
    setPosts((prev) => prev.filter((item) => item.id !== postId));
  };

  const uploadGalleryPhoto = async () => {
    if (!isOwnProfile || galleryFiles.length === 0 || isUploadingGalleryPhoto) return;

    setIsUploadingGalleryPhoto(true);
    try {
      const created = await postsService.createPost({
        visibility: "Public",
        mediaFiles: galleryFiles.slice(0, 1),
      });
      setPosts((prev) => [created, ...prev]);
      setGalleryFiles([]);
      pushToast("Photo added to your gallery", "success");
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to add gallery photo", "error");
    } finally {
      setIsUploadingGalleryPhoto(false);
    }
  };

  const sendMessage = async () => {
    if (!profile || isOwnProfile || isSendingMessage) return;
    setIsSendingMessage(true);
    try {
      const conversation = await messagesService.startConversation(profile.id);
      router.push(`/messages?conversationId=${conversation.id}`);
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to open conversation", "error");
    } finally {
      setIsSendingMessage(false);
    }
  };

  if (loading || !profile) return <LoadingScreen label="Loading profile" />;

  return (
    <>
      <ProfileHeader
        profile={{ ...profile, isOwnProfile }}
        onToggleFollow={toggleFollow}
        onToggleBlock={toggleBlock}
        onSendMessage={sendMessage}
        isMutatingRelationship={isMutatingRelationship}
        isSendingMessage={isSendingMessage}
      />

      <section className="glass-panel p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[var(--foreground)]">Photo Gallery</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {isOwnProfile
                ? "Upload photos that stay on your profile until you remove them."
                : "Browse this profile's saved photo moments."}
            </p>
          </div>

          {isOwnProfile ? (
            <div className="w-full max-w-md space-y-3">
              <MediaUploader
                files={galleryFiles}
                onChange={(files) => setGalleryFiles(files.slice(0, 1))}
                accept="image/*"
                multiple={false}
              />
              <Button
                onClick={() => void uploadGalleryPhoto()}
                disabled={galleryFiles.length === 0 || isUploadingGalleryPhoto}
              >
                {isUploadingGalleryPhoto ? "Adding photo..." : "Add photo to gallery"}
              </Button>
            </div>
          ) : null}
        </div>

        {photoPosts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[var(--border)] bg-white/70 px-4 py-10 text-center text-sm text-[var(--muted-foreground)]">
            {isOwnProfile ? "You have not added any gallery photos yet." : "No gallery photos yet."}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photoPosts.map((post) => {
              const cover = normalizeMediaUrl(post.media.find((media) => media.mediaType === "Image")?.url);

              return (
                <Link
                  key={post.id}
                  href={`/posts/${post.id}`}
                  className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  {cover ? (
                    <Image
                      src={cover}
                      alt={post.content || `${post.authorUsername}'s gallery photo`}
                      width={520}
                      height={520}
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-square w-full bg-[var(--panel)]" />
                  )}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-[var(--muted-foreground)]">
                    <span>{post.likesCount} likes</span>
                    <span>{post.commentsCount} comments</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {posts.length === 0 ? (
        <EmptyState title="No posts yet" description="This profile has not published any posts yet." />
      ) : (
        <div className="space-y-3">
          <section className="glass-panel p-5">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">Recent Posts</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Full activity feed for this profile.</p>
          </section>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onLike={likePost}
              onSave={savePost}
              onDelete={deletePost}
              onRefresh={refreshPosts}
            />
          ))}
        </div>
      )}
    </>
  );
}
