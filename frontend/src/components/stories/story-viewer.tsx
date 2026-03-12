"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { Story } from "@/types/story";
import { normalizeMediaUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface StoryViewerProps {
  stories: Story[];
  onDeleteStory?: (storyId: string) => Promise<void>;
}

export function StoryViewer({ stories, onDeleteStory }: StoryViewerProps) {
  const [index, setIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const current = stories[index];

  const mediaUrl = useMemo(() => normalizeMediaUrl(current?.media?.[0]?.url), [current]);

  if (!current) {
    return (
      <div className="glass-panel p-6 text-center text-sm text-[var(--muted-foreground)]">
        No active stories for this user.
      </div>
    );
  }

  const handleDelete = async () => {
    if (!onDeleteStory || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteStory(current.id);
      setIndex((prev) => Math.max(0, prev - 1));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="glass-panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Stories · @{current.authorUsername}</h2>
        <div className="flex items-center gap-3">
          <p className="text-xs text-[var(--muted-foreground)]">
            {index + 1}/{stories.length}
          </p>
          {current.isOwnStory && onDeleteStory ? (
            <Button variant="danger" onClick={() => void handleDelete()} disabled={isDeleting}>
              {isDeleting ? "Deleting…" : "Delete"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-slate-50">
        {mediaUrl ? (
          <Image src={mediaUrl} alt="Story media" width={900} height={1200} className="h-auto w-full object-cover" />
        ) : (
          <div className="grid min-h-[320px] place-items-center p-6 text-center text-[var(--foreground)]">
            {current.text || "Story without media"}
          </div>
        )}
      </div>

      {current.text ? <p className="mt-3 text-sm text-[var(--foreground)]">{current.text}</p> : null}

      <div className="mt-4 flex justify-between">
        <Button variant="ghost" onClick={() => setIndex((prev) => Math.max(0, prev - 1))} disabled={index === 0}>
          Previous
        </Button>
        <Button onClick={() => setIndex((prev) => Math.min(stories.length - 1, prev + 1))} disabled={index >= stories.length - 1}>
          Next
        </Button>
      </div>
    </section>
  );
}
