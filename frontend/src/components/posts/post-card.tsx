"use client";

import { Heart, MessageCircle, Bookmark } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useAuthStore } from "@/store/auth-store";
import type { Post } from "@/types/post";
import { normalizeMediaUrl, toRelativeTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { PostActionsMenu } from "@/components/posts/post-actions-menu";

interface PostCardProps {
  post: Post;
  onLike: (post: Post) => Promise<void>;
  onSave: (post: Post) => Promise<void>;
  onDelete?: (postId: string) => Promise<void>;
  onRefresh?: () => Promise<void>;
}

export function PostCard({ post, onLike, onSave, onDelete, onRefresh }: PostCardProps) {
  const currentUser = useAuthStore((state) => state.user);
  const isOwner = currentUser?.id === post.authorId;
  const avatar = normalizeMediaUrl(post.authorAvatarUrl);

  const handleDelete = onDelete || (() => Promise.resolve());
  const handleRefresh = onRefresh || (() => Promise.resolve());

  return (
    <article className="glass-panel animate-rise p-4">
      <header className="flex items-center justify-between gap-3">
        <Link href={`/profile/${post.authorUsername}`} className="flex items-center gap-3 flex-1">
          <div className="relative h-11 w-11 overflow-hidden rounded-xl bg-[var(--panel)]">
            {avatar ? (
              <Image src={avatar} alt={post.authorUsername} fill className="object-cover" sizes="44px" />
            ) : (
              <span className="grid h-full place-items-center text-sm font-semibold text-[var(--muted-foreground)]">
                {post.authorUsername.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--foreground)]">
              {post.authorDisplayName || post.authorUsername}
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">@{post.authorUsername} · {toRelativeTime(post.createdAt)}</p>
          </div>
        </Link>
        {isOwner && (
          <PostActionsMenu
            post={post}
            isOwner={isOwner}
            onDelete={handleDelete}
            onRefresh={handleRefresh}
          />
        )}
      </header>

      {post.content ? (
        <Link href={`/posts/${post.id}`} className="mt-4 block whitespace-pre-wrap text-sm leading-6 text-[var(--foreground)] hover:underline">
          {post.content}
        </Link>
      ) : null}

      {post.media?.[0] ? (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border)] bg-black/5">
          <Image
            src={normalizeMediaUrl(post.media[0].url) || ""}
            alt="Post media"
            width={900}
            height={640}
            className="h-auto w-full object-cover"
          />
        </div>
      ) : null}

      <div className="mt-4 flex items-center gap-3 text-sm">
        <button
          type="button"
          onClick={() => void onLike(post)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition",
            post.isLikedByCurrentUser ? "bg-rose-100 text-rose-600" : "text-[var(--muted-foreground)] hover:bg-[var(--panel)]",
          )}
        >
          <Heart size={16} className={post.isLikedByCurrentUser ? "fill-rose-600" : ""} />
          {post.likesCount}
        </button>

        <Link
          href={`/posts/${post.id}#comments`}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[var(--muted-foreground)] transition hover:bg-[var(--panel)]"
          aria-label="Open comments"
        >
          <MessageCircle size={16} />
          {post.commentsCount}
        </Link>

        <button
          type="button"
          onClick={() => void onSave(post)}
          className={cn(
            "ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition",
            post.isSavedByCurrentUser ? "bg-emerald-100 text-emerald-700" : "text-[var(--muted-foreground)] hover:bg-[var(--panel)]",
          )}
        >
          <Bookmark size={16} className={post.isSavedByCurrentUser ? "fill-emerald-600" : ""} />
          Save
        </button>
      </div>
    </article>
  );
}
