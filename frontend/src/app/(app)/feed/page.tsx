"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CreatePostCard } from "@/components/posts/create-post-card";
import { FeedList } from "@/components/posts/feed-list";
import { StoryStrip } from "@/components/stories/story-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { postsService } from "@/services/posts-service";
import { storiesService } from "@/services/stories-service";
import type { Post } from "@/types/post";
import type { StoryGroup } from "@/types/story";

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [feed, storyFeed] = await Promise.all([postsService.getFeed(), storiesService.getFeed()]);
      setPosts(feed.items || []);
      setStories(storyFeed || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const createPost = async (payload: {
    content?: string;
    visibility: "Public" | "FriendsOnly" | "OnlyMe";
    mediaFiles?: File[];
  }) => {
    const post = await postsService.createPost(payload);
    setPosts((prev) => [post, ...prev]);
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
      prev.map((item) =>
        item.id === post.id ? { ...item, isLikedByCurrentUser: true, likesCount: item.likesCount + 1 } : item,
      ),
    );
  };

  const savePost = async (post: Post) => {
    if (post.isSavedByCurrentUser) {
      await postsService.unsavePost(post.id);
      setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, isSavedByCurrentUser: false } : item)));
      return;
    }

    await postsService.savePost(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, isSavedByCurrentUser: true } : item)));
  };

  const deletePost = async (postId: string) => {
    await postsService.deletePost(postId);
    setPosts((prev) => prev.filter((item) => item.id !== postId));
  };

  if (loading) {
    return <LoadingScreen label="Loading your feed" />;
  }

  return (
    <>
      <section className="glass-panel p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="page-title">Home Feed</h1>
            <p className="page-subtitle">Follow updates from people and communities you care about.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/stories/create" className="text-sm font-semibold text-[var(--accent)] hover:underline">
              Add story
            </Link>
            <Link href="/posts/create" className="text-sm font-semibold text-[var(--accent)] hover:underline">
              Open full post composer
            </Link>
          </div>
        </div>
      </section>

      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}

      <StoryStrip groups={stories} />
      <CreatePostCard onCreate={createPost} />

      {posts.length === 0 ? (
        <EmptyState title="Your feed is quiet" description="Follow people or publish your first post to start seeing content here." />
      ) : (
        <FeedList posts={posts} onLike={likePost} onSave={savePost} onDelete={deletePost} onRefresh={loadFeed} />
      )}
    </>
  );
}
