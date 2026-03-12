import type { Post } from "@/types/post";
import { PostCard } from "@/components/posts/post-card";

interface FeedListProps {
  posts: Post[];
  onLike: (post: Post) => Promise<void>;
  onSave: (post: Post) => Promise<void>;
  onDelete?: (postId: string) => Promise<void>;
  onRefresh?: () => Promise<void>;
}

export function FeedList({ posts, onLike, onSave, onDelete, onRefresh }: FeedListProps) {
  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onLike={onLike}
          onSave={onSave}
          onDelete={onDelete}
          onRefresh={onRefresh}
        />
      ))}
    </div>
  );
}
