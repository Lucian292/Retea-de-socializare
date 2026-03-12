"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { StoryViewer } from "@/components/stories/story-viewer";
import { storiesService } from "@/services/stories-service";
import { useToastStore } from "@/store/toast-store";
import type { Story } from "@/types/story";

export default function StoryViewerPage() {
  const params = useParams<{ authorId: string }>();
  const authorId = useMemo(() => params.authorId, [params.authorId]);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const pushToast = useToastStore((state) => state.push);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await storiesService.getUserStories(authorId);
        setStories(result || []);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [authorId]);

  const deleteStory = async (storyId: string) => {
    await storiesService.deleteStory(storyId);
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    pushToast("Story deleted", "success");
  };

  if (loading) return <LoadingScreen label="Loading stories" />;

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Story Viewer</h1>
        <p className="page-subtitle">Browse active story moments for this profile.</p>
      </section>
      <StoryViewer stories={stories} onDeleteStory={deleteStory} />
    </>
  );
}
