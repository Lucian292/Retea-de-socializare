"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { PostCard } from "@/components/posts/post-card";
import { CommentsSection } from "@/components/comments/comments-section";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { postsService } from "@/services/posts-service";
import type { Post } from "@/types/post";

export default function PostDetailsPage() {
  const params = useParams<{ postId: string }>();
  const postId = useMemo(() => params.postId, [params.postId]);

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await postsService.getPost(postId);
        setPost(result);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [postId]);

  const likePost = async (item: Post) => {
    if (!post) return;

    if (item.isLikedByCurrentUser) {
      await postsService.unlikePost(item.id);
      setPost({ ...post, isLikedByCurrentUser: false, likesCount: Math.max(0, post.likesCount - 1) });
      return;
    }

    await postsService.likePost(item.id);
    setPost({ ...post, isLikedByCurrentUser: true, likesCount: post.likesCount + 1 });
  };

  const savePost = async (item: Post) => {
    if (!post) return;

    if (item.isSavedByCurrentUser) {
      await postsService.unsavePost(item.id);
      setPost({ ...post, isSavedByCurrentUser: false });
      return;
    }

    await postsService.savePost(item.id);
    setPost({ ...post, isSavedByCurrentUser: true });
  };

  const refreshPost = async () => {
    const result = await postsService.getPost(postId);
    setPost(result);
  };

  const deletePost = async (targetPostId: string) => {
    await postsService.deletePost(targetPostId);
    setPost(null);
  };

  if (loading) return <LoadingScreen label="Loading post" />;
  if (!post) return <EmptyState title="Post not found" description="It may have been removed or is no longer accessible." />;

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Post Details</h1>
        <p className="page-subtitle">See full context and conversation around this post.</p>
      </section>

      <PostCard post={post} onLike={likePost} onSave={savePost} onDelete={deletePost} onRefresh={refreshPost} />
      <CommentsSection postId={post.id} />
    </>
  );
}
