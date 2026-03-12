"use client";

import Image from "next/image";
import Link from "next/link";
import type { StoryGroup } from "@/types/story";
import { normalizeMediaUrl } from "@/lib/utils";

interface StoryStripProps {
  groups: StoryGroup[];
}

export function StoryStrip({ groups }: StoryStripProps) {
  if (groups.length === 0) {
    return null;
  }

  return (
    <section className="glass-panel overflow-hidden p-3">
      <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-1">
        {groups.map((group) => {
          const avatar = normalizeMediaUrl(group.authorAvatarUrl);
          return (
            <Link
              key={group.authorId}
              href={`/stories/${group.authorId}`}
              className="group flex min-w-[88px] flex-col items-center gap-2"
              title={`${group.authorUsername}'s stories`}
            >
              <div
                className={`relative h-16 w-16 overflow-hidden rounded-2xl border-2 p-0.5 transition ${
                  group.hasUnviewedStories
                    ? "border-[var(--accent)] shadow-[0_0_0_4px_rgba(9,132,227,0.15)]"
                    : "border-[var(--border)]"
                }`}
              >
                <div className="relative h-full w-full overflow-hidden rounded-xl bg-[var(--panel)]">
                  {avatar ? (
                    <Image src={avatar} alt={group.authorUsername} fill className="object-cover" sizes="64px" />
                  ) : (
                    <span className="grid h-full place-items-center text-xs font-semibold text-[var(--muted-foreground)]">
                      {group.authorUsername.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
              <span className="max-w-[88px] truncate text-xs text-[var(--muted-foreground)]">@{group.authorUsername}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
