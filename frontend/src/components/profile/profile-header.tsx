import Link from "next/link";
import { normalizeMediaUrl } from "@/lib/utils";
import type { UserProfile } from "@/types/user";
import { FollowButton } from "@/components/profile/follow-button";
import { Button } from "@/components/ui/button";

interface ProfileHeaderProps {
  profile: UserProfile;
  onToggleFollow: () => Promise<void>;
  onToggleBlock: () => Promise<void>;
  onSendMessage?: () => Promise<void>;
  isMutatingRelationship?: boolean;
  isSendingMessage?: boolean;
}

export function ProfileHeader({ profile, onToggleFollow, onToggleBlock, onSendMessage, isMutatingRelationship = false, isSendingMessage = false }: ProfileHeaderProps) {
  return (
    <section className="glass-panel overflow-hidden">
      <div
        className="h-36 w-full"
        style={{
          backgroundImage: profile.coverUrl
            ? `url(${normalizeMediaUrl(profile.coverUrl) || ""})`
            : "linear-gradient(120deg,#0ea5e9,#22c55e)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      <div className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="page-title">{profile.displayName || profile.username}</h1>
            <p className="text-sm text-[var(--muted-foreground)]">@{profile.username}</p>
            {profile.bio ? <p className="mt-3 text-sm text-[var(--foreground)]">{profile.bio}</p> : null}
          </div>

          {profile.isOwnProfile ? (
            <Link href="/profile/edit" className="text-sm font-semibold text-[var(--accent)] hover:underline">
              Edit profile
            </Link>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {!profile.isBlocked && !profile.isBlockedBy && onSendMessage ? (
                <Button
                  variant="ghost"
                  onClick={() => void onSendMessage()}
                  disabled={isSendingMessage}
                >
                  {isSendingMessage ? "Opening…" : "Message"}
                </Button>
              ) : null}
              {!profile.isBlocked ? (
                <FollowButton
                  isFollowing={profile.isFollowing}
                  onToggle={onToggleFollow}
                  disabled={isMutatingRelationship || profile.isBlockedBy}
                />
              ) : null}
              <Button
                variant={profile.isBlocked ? "danger" : "ghost"}
                onClick={() => void onToggleBlock()}
                disabled={isMutatingRelationship}
              >
                {profile.isBlocked ? "Unblock" : "Block"}
              </Button>
            </div>
          )}
        </div>

        {profile.isBlockedBy ? (
          <p className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-xs text-[var(--muted-foreground)]">
            This user has restricted interactions with your account.
          </p>
        ) : null}
        {profile.isBlocked ? (
          <p className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-xs text-[var(--muted-foreground)]">
            You blocked this user. Unblock to follow or interact again.
          </p>
        ) : null}

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[var(--panel)] p-3">
            <p className="text-xl font-semibold text-[var(--foreground)]">{profile.postsCount}</p>
            <p className="text-xs text-[var(--muted-foreground)]">Posts</p>
          </div>
          <Link
            href={`/profile/${profile.username}/followers`}
            className="rounded-xl bg-[var(--panel)] p-3 transition hover:bg-white"
          >
            <p className="text-xl font-semibold text-[var(--foreground)]">{profile.followersCount}</p>
            <p className="text-xs text-[var(--muted-foreground)]">Followers</p>
          </Link>
          <Link
            href={`/profile/${profile.username}/following`}
            className="rounded-xl bg-[var(--panel)] p-3 transition hover:bg-white"
          >
            <p className="text-xl font-semibold text-[var(--foreground)]">{profile.followingCount}</p>
            <p className="text-xs text-[var(--muted-foreground)]">Following</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
