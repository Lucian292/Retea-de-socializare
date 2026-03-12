"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { normalizeMediaUrl } from "@/lib/utils";
import { messagesService } from "@/services/messages-service";
import { usersService } from "@/services/users-service";
import { useAuthStore } from "@/store/auth-store";
import { useToastStore } from "@/store/toast-store";
import type { UserSummary } from "@/types/user";

type ConnectionsMode = "followers" | "following";

interface ConnectionsPageProps {
  username: string;
  mode: ConnectionsMode;
}

export function ConnectionsPage({ username, mode }: ConnectionsPageProps) {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const pushToast = useToastStore((state) => state.push);
  const router = useRouter();

  const [targetUserId, setTargetUserId] = useState<string | null>(null);
  const [items, setItems] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const [messagingUserId, setMessagingUserId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setPage(1);

      try {
        const profile = await usersService.getProfileByUsername(username);
        setTargetUserId(profile.id);

        const result =
          mode === "followers"
            ? await usersService.getFollowers(profile.id, 1, 20)
            : await usersService.getFollowing(profile.id, 1, 20);

        setItems(result.items || []);
        setHasMore(result.pageNumber < result.totalPages);
      } catch (error) {
        pushToast(error instanceof Error ? error.message : "Failed to load users", "error");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [mode, pushToast, username]);

  const loadMore = async () => {
    if (!targetUserId || isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    const nextPage = page + 1;

    try {
      const result =
        mode === "followers"
          ? await usersService.getFollowers(targetUserId, nextPage, 20)
          : await usersService.getFollowing(targetUserId, nextPage, 20);

      setItems((prev) => [...prev, ...(result.items || [])]);
      setPage(nextPage);
      setHasMore(result.pageNumber < result.totalPages);
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to load more users", "error");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const toggleFollow = async (user: UserSummary) => {
    if (!user.id || user.id === currentUserId || actionUserId === user.id) return;

    setActionUserId(user.id);
    try {
      if (user.isFollowing) {
        await usersService.unfollowUser(user.id);
        setItems((prev) => prev.map((item) => (item.id === user.id ? { ...item, isFollowing: false } : item)));
        return;
      }

      await usersService.followUser(user.id);
      setItems((prev) => prev.map((item) => (item.id === user.id ? { ...item, isFollowing: true } : item)));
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

  if (loading) return <LoadingScreen label={`Loading ${mode}`} />;

  const pageTitle = mode === "followers" ? "Followers" : "Following";
  const emptyTitle = mode === "followers" ? "No followers yet" : "Not following anyone yet";
  const emptyDescription =
    mode === "followers"
      ? "When people follow this profile, they will show up here."
      : "Follow users to build your social graph.";

  return (
    <>
      <section className="glass-panel p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="page-title">{pageTitle}</h1>
            <p className="page-subtitle">Connections for @{username}</p>
          </div>
          <Link href={`/profile/${username}`} className="text-sm font-semibold text-[var(--accent)] hover:underline">
            Back to profile
          </Link>
        </div>
      </section>

      {items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <section className="glass-panel p-4">
          <div className="space-y-2">
            {items.map((user) => {
              const avatar = normalizeMediaUrl(user.avatarUrl);
              const isCurrentUser = user.id === currentUserId;

              return (
                <article
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white px-3 py-2"
                >
                  <Link href={`/profile/${user.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="relative h-10 w-10 overflow-hidden rounded-xl bg-[var(--panel)]">
                      {avatar ? (
                        <Image src={avatar} alt={user.username} fill className="object-cover" sizes="40px" />
                      ) : (
                        <span className="grid h-full place-items-center text-xs font-semibold text-[var(--muted-foreground)]">
                          {user.username.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {user.displayName || user.username}
                      </p>
                      <p className="truncate text-xs text-[var(--muted-foreground)]">@{user.username}</p>
                    </div>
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
                </article>
              );
            })}
          </div>

          {hasMore ? (
            <div className="mt-4 flex justify-center">
              <Button variant="ghost" onClick={() => void loadMore()} disabled={isLoadingMore}>
                {isLoadingMore ? "Loading..." : "Load more"}
              </Button>
            </div>
          ) : null}
        </section>
      )}
    </>
  );
}
