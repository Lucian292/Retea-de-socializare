"use client";

import { MoreVertical } from "lucide-react";
import { useState } from "react";
import type { Post } from "@/types/post";
import { Modal } from "@/components/ui/modal";
import { EditPostModal } from "@/components/posts/edit-post-modal";

interface PostActionsMenuProps {
  post: Post;
  isOwner: boolean;
  onDelete: (postId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function PostActionsMenu({ post, isOwner, onDelete, onRefresh }: PostActionsMenuProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOwner) return null;

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this post?")) return;
    try {
      setIsDeleting(true);
      await onDelete(post.id);
      await onRefresh();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowMenu(!showMenu)}
          className="p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--panel)] rounded-lg transition"
          aria-label="Post options"
        >
          <MoreVertical size={18} />
        </button>

        {showMenu && (
          <div className="absolute right-0 top-full mt-1 bg-[var(--panel)] border border-[var(--border)] rounded-lg shadow-lg z-10 min-w-max">
            <button
              type="button"
              onClick={() => {
                setShowEditModal(true);
                setShowMenu(false);
              }}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-[var(--background)] text-[var(--foreground)] transition"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-[var(--background)] text-red-500 transition disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        )}
      </div>

      <EditPostModal
        post={post}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSave={async () => {
          setShowEditModal(false);
          await onRefresh();
        }}
      />
    </>
  );
}
