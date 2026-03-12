"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MediaUploader } from "@/components/forms/media-uploader";
import { Modal } from "@/components/ui/modal";
import { postsService } from "@/services/posts-service";
import { useToastStore } from "@/store/toast-store";
import type { PostVisibility } from "@/types/post";

export default function CreatePostPage() {
  const router = useRouter();
  const pushToast = useToastStore((state) => state.push);

  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<PostVisibility>("Public");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    if (!content.trim() && mediaFiles.length === 0) {
      pushToast("Add text or media before posting", "info");
      return;
    }

    setConfirmOpen(true);
  };

  const publish = async () => {
    setSaving(true);
    try {
      await postsService.createPost({ content: content.trim() || undefined, visibility, mediaFiles });
      pushToast("Post published", "success");
      router.replace("/feed");
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to publish post", "error");
    } finally {
      setSaving(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Create Post</h1>
        <p className="page-subtitle">Compose a post with text and media attachments.</p>
      </section>

      <form onSubmit={submit} className="glass-panel space-y-4 p-5">
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="What's happening?"
          className="h-40 w-full resize-none rounded-xl border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--accent)]"
        />

        <div>
          <label className="mb-1 block text-sm font-medium text-[var(--foreground)]">Visibility</label>
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as PostVisibility)}
            className="h-10 rounded-lg border border-[var(--border)] bg-white px-2 text-sm outline-none"
          >
            <option value="Public">Public</option>
            <option value="FriendsOnly">Friends only</option>
            <option value="OnlyMe">Only me</option>
          </select>
        </div>

        <MediaUploader files={mediaFiles} onChange={setMediaFiles} />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit">Publish</Button>
        </div>
      </form>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Publish post?">
        <p className="text-sm text-[var(--muted-foreground)]">Your post will be visible according to selected privacy settings.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
            Back
          </Button>
          <Button onClick={() => void publish()} disabled={saving}>
            {saving ? "Publishing..." : "Confirm"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
