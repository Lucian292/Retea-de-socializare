"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { PostCard } from "@/components/posts/post-card";
import { postsService } from "@/services/posts-service";
import type { Post } from "@/types/post";

export default function SavedPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await postsService.getSavedPosts();
        setPosts(result.items || []);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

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
    await postsService.unsavePost(post.id);
    setPosts((prev) => prev.filter((item) => item.id !== post.id));
  };

  const deletePost = async (postId: string) => {
    await postsService.deletePost(postId);
    setPosts((prev) => prev.filter((item) => item.id !== postId));
  };

  if (loading) return <LoadingScreen label="Loading saved posts" />;

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Saved Posts</h1>
        <p className="page-subtitle">Keep references and ideas in your personal archive.</p>
      </section>

      {posts.length === 0 ? (
        <EmptyState title="No saved posts" description="Posts you save will appear here for quick access." />
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onLike={likePost} onSave={savePost} onDelete={deletePost} />
          ))}
        </div>
      )}
    </>
  );
}
