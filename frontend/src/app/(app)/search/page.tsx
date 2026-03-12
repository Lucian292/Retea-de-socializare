"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { messagesService } from "@/services/messages-service";
import { postsService } from "@/services/posts-service";
import { usersService } from "@/services/users-service";
import { useAuthStore } from "@/store/auth-store";
import { useToastStore } from "@/store/toast-store";
import type { Post } from "@/types/post";
import type { UserSummary } from "@/types/user";

export default function SearchPage() {
  const router = useRouter();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const pushToast = useToastStore((state) => state.push);

  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const [messagingUserId, setMessagingUserId] = useState<string | null>(null);

  const onSearch = async (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setHasSearched(true);

    try {
      const [usersResult, postsResult] = await Promise.all([
        usersService.searchUsers(query.trim()),
        postsService.searchPosts(query.trim()),
      ]);

      setUsers(usersResult.items || []);
      setPosts(postsResult.items || []);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleFollow = async (user: UserSummary) => {
    if (!user.id || user.id === currentUserId || actionUserId === user.id) return;
    setActionUserId(user.id);
    try {
      if (user.isFollowing) {
        await usersService.unfollowUser(user.id);
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, isFollowing: false } : u)));
      } else {
        await usersService.followUser(user.id);
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, isFollowing: true } : u)));
      }
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to update follow state", "error");
    } finally {
      setActionUserId(null);
    }
  };

  const startMessage = async (user: UserSummary) => {
    if (!user.id || user.id === currentUserId || messagingUserId === user.id) return;
    setMessagingUserId(user.id);
    try {
      const conversation = await messagesService.startConversation(user.id);
      router.push(`/messages?conversationId=${conversation.id}`);
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to open conversation", "error");
    } finally {
      setMessagingUserId(null);
    }
  };

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Search</h1>
        <p className="page-subtitle">Discover people and posts across the network.</p>

        <form onSubmit={onSearch} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by username, display name, or post content..."
            className="h-11"
          />
          <Button type="submit" disabled={isSearching} className="sm:w-[120px]">
            {isSearching ? "Searching" : "Search"}
          </Button>
        </form>
      </section>

      {hasSearched && users.length === 0 && posts.length === 0 ? (
        <EmptyState title="No results" description="Try a different keyword or broader query." />
      ) : null}

      {users.length > 0 ? (
        <section className="glass-panel p-5">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Users</h2>
          <div className="mt-3 grid gap-2">
            {users.map((user) => {
              const isCurrentUser = user.id === currentUserId;
              return (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white px-3 py-2"
                >
                  <Link
                    href={`/profile/${user.username}`}
                    className="min-w-0 flex-1 transition hover:opacity-80"
                  >
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {user.displayName || user.username}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">@{user.username}</p>
                  </Link>

                  {isCurrentUser ? (
                    <span className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--muted-foreground)]">
                      You
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => void startMessage(user)}
                        disabled={messagingUserId === user.id}
                        className="h-9"
                      >
                        {messagingUserId === user.id ? "Opening…" : "Message"}
                      </Button>
                      <Button
                        variant={user.isFollowing ? "ghost" : "primary"}
                        onClick={() => void toggleFollow(user)}
                        disabled={actionUserId === user.id}
                        className="h-9"
                      >
                        {actionUserId === user.id ? "Updating..." : user.isFollowing ? "Unfollow" : "Follow"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {posts.length > 0 ? (
        <section className="glass-panel p-5">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Posts</h2>
          <div className="mt-3 space-y-2">
            {posts.map((post) => (
              <article key={post.id} className="rounded-xl border border-[var(--border)] bg-white p-3">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  {post.authorDisplayName || post.authorUsername}
                </p>
                <p className="mt-1 text-sm text-[var(--foreground)]">{post.content || "(media post)"}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
