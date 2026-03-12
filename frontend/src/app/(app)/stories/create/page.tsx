"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MediaUploader } from "@/components/forms/media-uploader";
import { storiesService } from "@/services/stories-service";
import { useToastStore } from "@/store/toast-store";

export default function CreateStoryPage() {
  const router = useRouter();
  const pushToast = useToastStore((state) => state.push);

  const [text, setText] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    const content = text.trim();
    const mediaFile = mediaFiles[0];

    if (!content && !mediaFile) {
      pushToast("Add text or media before publishing your story", "info");
      return;
    }

    setSaving(true);
    try {
      const created = await storiesService.createStory(content || undefined, mediaFile);
      pushToast("Story published", "success");
      router.replace(`/stories/${created.authorId}`);
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to publish story", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Create Story</h1>
        <p className="page-subtitle">Share a quick photo, video or text update that expires automatically.</p>
      </section>

      <form onSubmit={submit} className="glass-panel space-y-4 p-5">
        <div>
          <label className="mb-1 block text-sm font-medium text-[var(--foreground)]">Story text (optional)</label>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Say something..."
            className="h-28 w-full resize-none rounded-xl border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <MediaUploader
          files={mediaFiles}
          onChange={(files) => setMediaFiles(files.slice(0, 1))}
          accept="image/*,video/*"
          multiple={false}
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Publishing..." : "Publish story"}
          </Button>
        </div>
      </form>
    </>
  );
}
