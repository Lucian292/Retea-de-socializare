"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import type { PostVisibility } from "@/types/post";
import { Button } from "@/components/ui/button";
import { MediaUploader } from "@/components/forms/media-uploader";

interface CreatePostCardProps {
  onCreate: (payload: { content?: string; visibility: PostVisibility; mediaFiles?: File[] }) => Promise<void>;
}

export function CreatePostCard({ onCreate }: CreatePostCardProps) {
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<PostVisibility>("Public");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    if (!content.trim() && mediaFiles.length === 0) return;

    setIsSubmitting(true);
    try {
      await onCreate({
        content: content.trim() || undefined,
        visibility,
        mediaFiles,
      });
      setContent("");
      setMediaFiles([]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="glass-panel p-4">
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Share what you're building, learning, or feeling..."
        className="h-28 w-full resize-none rounded-xl border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none transition focus:border-[var(--accent)]"
      />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as PostVisibility)}
            className="h-10 rounded-lg border border-[var(--border)] bg-white px-2 text-sm outline-none"
          >
            <option value="Public">Public</option>
            <option value="FriendsOnly">Friends only</option>
            <option value="OnlyMe">Only me</option>
          </select>

          {mediaFiles.length > 0 ? (
            <span className="rounded-full bg-[var(--panel)] px-3 py-1 text-xs text-[var(--muted-foreground)]">
              {mediaFiles.length} file(s)
            </span>
          ) : null}
        </div>

        <Button onClick={submit} disabled={isSubmitting} className="gap-2">
          <Send size={16} />
          {isSubmitting ? "Posting..." : "Post"}
        </Button>
      </div>

      <div className="mt-3">
        <MediaUploader files={mediaFiles} onChange={setMediaFiles} />
      </div>
    </section>
  );
}
