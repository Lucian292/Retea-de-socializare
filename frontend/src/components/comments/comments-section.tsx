"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import * as SignalR from "@microsoft/signalr";
import { Heart, MessageCircle, MoreVertical } from "lucide-react";
import { appConfig } from "@/lib/config";
import { postsService } from "@/services/posts-service";
import { useAuthStore } from "@/store/auth-store";
import type { Comment } from "@/types/post";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EditCommentModal } from "@/components/comments/edit-comment-modal";
import { toRelativeTime } from "@/lib/utils";
import { useToastStore } from "@/store/toast-store";

interface CommentsSectionProps {
  postId: string;
}

export function CommentsSection({ postId }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [repliesByParent, setRepliesByParent] = useState<Record<string, Comment[]>>({});
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [replyDraftByParent, setReplyDraftByParent] = useState<Record<string, string>>({});
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [isSubmittingReply, setIsSubmittingReply] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const currentUser = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const knownCommentIdsRef = useRef<Set<string>>(new Set());
  const pushToast = useToastStore((state) => state.push);

  const loadComments = useCallback(async () => {
    try {
      const result = await postsService.getComments(postId);
      const items = result.items || [];
      setComments(items);
      setRepliesByParent({});
      setExpandedReplies({});
      knownCommentIdsRef.current = new Set(items.map((item) => item.id));
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Failed to load comments", "error");
    } finally {
      setLoading(false);
    }
  }, [postId, pushToast]);

  const loadReplies = async (commentId: string, force = false) => {
    if (!force && repliesByParent[commentId]) {
      setExpandedReplies((prev) => ({ ...prev, [commentId]: true }));
      return;
    }

    try {
      const result = await postsService.getReplies(commentId);
      const items = result.items || [];
      items.forEach((item) => knownCommentIdsRef.current.add(item.id));
      setRepliesByParent((prev) => ({ ...prev, [commentId]: items }));
      setExpandedReplies((prev) => ({ ...prev, [commentId]: true }));
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to load replies", "error");
    }
  };

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  // Close open menu when clicking outside
  useEffect(() => {
    if (!openMenuId) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [openMenuId]);

  // Real-time comments via SignalR
  useEffect(() => {
    if (!accessToken) return;

    const connection = new SignalR.HubConnectionBuilder()
      .withUrl(`${appConfig.signalrUrl}/hubs/chat`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect()
      .withHubProtocol(new SignalR.JsonHubProtocol())
      .configureLogging(SignalR.LogLevel.Warning)
      .build();

    connection.on("CommentAdded", (comment: Comment) => {
      const normalizedComment: Comment = {
        ...comment,
        isOwnComment: comment.authorId === currentUser?.id,
      };

      // Avoid echo duplicates for the author and ignore already-processed ids.
      if (normalizedComment.authorId === currentUser?.id) return;
      if (knownCommentIdsRef.current.has(normalizedComment.id)) return;
      knownCommentIdsRef.current.add(normalizedComment.id);

      if (normalizedComment.parentCommentId) {
        setComments((prev) =>
          prev.map((item) =>
            item.id === normalizedComment.parentCommentId
              ? { ...item, repliesCount: item.repliesCount + 1 }
              : item,
          ),
        );

        // Inject reply live only when replies are already loaded for that parent.
        setRepliesByParent((prev) => {
          const existingReplies = prev[normalizedComment.parentCommentId!];
          if (!existingReplies) return prev;
          if (existingReplies.some((reply) => reply.id === normalizedComment.id)) return prev;
          return {
            ...prev,
            [normalizedComment.parentCommentId!]: [normalizedComment, ...existingReplies],
          };
        });
        return;
      }

      setComments((prev) => {
        if (prev.some((c) => c.id === normalizedComment.id)) return prev;
        return [normalizedComment, ...prev];
      });
    });

    const start = async () => {
      await connection.start();
      await connection.invoke("JoinPostGroup", postId);
    };

    void start().catch(() => undefined);

    return () => {
      connection.off("CommentAdded");
      void connection.invoke("LeavePostGroup", postId).catch(() => undefined);
      void connection.stop();
    };
  }, [accessToken, currentUser?.id, postId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!newComment.trim()) return;

    try {
      const created = await postsService.createComment(postId, newComment.trim());
      if (!knownCommentIdsRef.current.has(created.id)) {
        knownCommentIdsRef.current.add(created.id);
        setComments((prev) => [created, ...prev]);
      }
      setNewComment("");
      pushToast("Comment added", "success");
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to add comment", "error");
    }
  };

  const updateCommentById = (
    commentId: string,
    updater: (comment: Comment) => Comment,
    parentCommentId?: string,
  ) => {
    if (parentCommentId) {
      setRepliesByParent((prev) => ({
        ...prev,
        [parentCommentId]: (prev[parentCommentId] || []).map((comment) =>
          comment.id === commentId ? updater(comment) : comment,
        ),
      }));
      return;
    }

    setComments((prev) => prev.map((comment) => (comment.id === commentId ? updater(comment) : comment)));
  };

  const handleLikeComment = async (comment: Comment, parentCommentId?: string) => {
    try {
      if (comment.isLikedByCurrentUser) {
        await postsService.unlikeComment(comment.id);
        updateCommentById(
          comment.id,
          (item) => ({
            ...item,
            isLikedByCurrentUser: false,
            likesCount: Math.max(0, item.likesCount - 1),
          }),
          parentCommentId,
        );
        return;
      }

      await postsService.likeComment(comment.id);
      updateCommentById(
        comment.id,
        (item) => ({
          ...item,
          isLikedByCurrentUser: true,
          likesCount: item.likesCount + 1,
        }),
        parentCommentId,
      );
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to update like", "error");
    }
  };

  const handleReply = async (parentComment: Comment) => {
    const replyText = (replyDraftByParent[parentComment.id] || "").trim();
    if (!replyText || isSubmittingReply === parentComment.id) return;

    setIsSubmittingReply(parentComment.id);
    try {
      const createdReply = await postsService.createComment(postId, replyText, parentComment.id);
      const isNewReply = !knownCommentIdsRef.current.has(createdReply.id);
      knownCommentIdsRef.current.add(createdReply.id);

      setRepliesByParent((prev) => ({
        ...prev,
        [parentComment.id]: (prev[parentComment.id] || []).some((reply) => reply.id === createdReply.id)
          ? prev[parentComment.id] || []
          : [createdReply, ...(prev[parentComment.id] || [])],
      }));
      setExpandedReplies((prev) => ({ ...prev, [parentComment.id]: true }));
      setReplyDraftByParent((prev) => ({ ...prev, [parentComment.id]: "" }));
      setReplyingToCommentId(null);

      setComments((prev) =>
        prev.map((comment) =>
          comment.id === parentComment.id && isNewReply
            ? { ...comment, repliesCount: comment.repliesCount + 1 }
            : comment,
        ),
      );

      pushToast("Reply added", "success");
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to add reply", "error");
    } finally {
      setIsSubmittingReply(null);
    }
  };

  const toggleReplies = async (comment: Comment) => {
    if (expandedReplies[comment.id]) {
      setExpandedReplies((prev) => ({ ...prev, [comment.id]: false }));
      return;
    }

    await loadReplies(comment.id);
  };

  const handleDeleteComment = async (commentId: string, parentCommentId?: string) => {
    if (!confirm("Delete this comment?")) return;

    try {
      await postsService.deleteComment(commentId);

      if (parentCommentId) {
        setRepliesByParent((prev) => ({
          ...prev,
          [parentCommentId]: (prev[parentCommentId] || []).filter((reply) => reply.id !== commentId),
        }));
        knownCommentIdsRef.current.delete(commentId);

        setComments((prev) =>
          prev.map((comment) =>
            comment.id === parentCommentId
              ? { ...comment, repliesCount: Math.max(0, comment.repliesCount - 1) }
              : comment,
          ),
        );
      } else {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        knownCommentIdsRef.current.delete(commentId);
        (repliesByParent[commentId] || []).forEach((reply) => knownCommentIdsRef.current.delete(reply.id));
        setRepliesByParent((prev) => {
          const next = { ...prev };
          delete next[commentId];
          return next;
        });
      }

      pushToast("Comment deleted", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Failed to delete comment", "error");
    }
  };

  const editingComment =
    showEditModal && editingCommentId
      ? comments.find((comment) => comment.id === editingCommentId) ||
        Object.values(repliesByParent)
          .flat()
          .find((comment) => comment.id === editingCommentId)
      : null;

  return (
    <section id="comments" className="glass-panel p-4">
      <h3 className="text-lg font-semibold text-[var(--foreground)]">Comments</h3>

      <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Input value={newComment} onChange={(event) => setNewComment(event.target.value)} placeholder="Write a comment" />
        <Button type="submit">Send</Button>
      </form>

      {loading ? (
        <p className="mt-4 text-sm text-[var(--muted-foreground)]">Loading comments...</p>
      ) : comments.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No comments yet" description="Be the first one to join this conversation." />
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {comments.map((comment) => {
            const isOwner = currentUser?.id === comment.authorId;
            const replies = repliesByParent[comment.id] || [];
            const areRepliesExpanded = !!expandedReplies[comment.id];

            return (
              <article key={comment.id} className="rounded-xl border border-[var(--border)] bg-white p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{comment.authorDisplayName || comment.authorUsername}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--muted-foreground)]">{toRelativeTime(comment.createdAt)}</span>
                    {isOwner && (
                      <div className="relative" ref={openMenuId === comment.id ? menuRef : null}>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId((prev) => (prev === comment.id ? null : comment.id))}
                          className="p-1 text-[var(--muted-foreground)] hover:bg-[var(--panel)] rounded transition"
                          aria-label="Comment options"
                        >
                          <MoreVertical size={16} />
                        </button>
                        {openMenuId === comment.id && (
                          <div className="absolute right-0 top-full mt-1 bg-[var(--panel)] border border-[var(--border)] rounded-lg shadow-lg z-10 min-w-max">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(comment.id);
                                setShowEditModal(true);
                                setOpenMenuId(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm hover:bg-[var(--background)] text-[var(--foreground)] transition"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => { void handleDeleteComment(comment.id); setOpenMenuId(null); }}
                              className="block w-full text-left px-4 py-2 text-sm hover:bg-[var(--background)] text-red-500 transition"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-sm text-[var(--foreground)]">{comment.content}</p>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => void handleLikeComment(comment)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
                      comment.isLikedByCurrentUser
                        ? "bg-rose-100 text-rose-600"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--panel)]"
                    }`}
                  >
                    <Heart size={14} className={comment.isLikedByCurrentUser ? "fill-rose-600" : ""} />
                    {comment.likesCount}
                  </button>

                  <button
                    type="button"
                    onClick={() => setReplyingToCommentId((prev) => (prev === comment.id ? null : comment.id))}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[var(--muted-foreground)] transition hover:bg-[var(--panel)]"
                  >
                    <MessageCircle size={14} />
                    Reply
                  </button>

                  {comment.repliesCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => void toggleReplies(comment)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[var(--muted-foreground)] transition hover:bg-[var(--panel)]"
                    >
                      {areRepliesExpanded ? "Hide replies" : "View replies"} ({comment.repliesCount})
                    </button>
                  ) : null}
                </div>

                {replyingToCommentId === comment.id ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleReply(comment);
                    }}
                    className="mt-3 flex flex-col gap-2 sm:flex-row"
                  >
                    <Input
                      value={replyDraftByParent[comment.id] || ""}
                      onChange={(event) =>
                        setReplyDraftByParent((prev) => ({ ...prev, [comment.id]: event.target.value }))
                      }
                      placeholder={`Reply to ${comment.authorUsername}`}
                    />
                    <Button type="submit" disabled={isSubmittingReply === comment.id}>
                      {isSubmittingReply === comment.id ? "Sending..." : "Send reply"}
                    </Button>
                  </form>
                ) : null}

                {areRepliesExpanded && replies.length > 0 ? (
                  <div className="mt-3 space-y-2 border-l-2 border-[var(--border)] pl-3">
                    {replies.map((reply) => {
                      const isReplyOwner = currentUser?.id === reply.authorId;
                      return (
                        <article key={reply.id} className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[var(--foreground)]">
                              {reply.authorDisplayName || reply.authorUsername}
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-[var(--muted-foreground)]">
                                {toRelativeTime(reply.createdAt)}
                              </span>

                              {isReplyOwner ? (
                                <div className="relative" ref={openMenuId === reply.id ? menuRef : null}>
                                  <button
                                    type="button"
                                    onClick={() => setOpenMenuId((prev) => (prev === reply.id ? null : reply.id))}
                                    className="rounded p-1 text-[var(--muted-foreground)] transition hover:bg-white"
                                    aria-label="Reply options"
                                  >
                                    <MoreVertical size={14} />
                                  </button>
                                  {openMenuId === reply.id && (
                                    <div className="absolute right-0 top-full z-10 mt-1 min-w-max rounded-lg border border-[var(--border)] bg-white shadow-lg">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingCommentId(reply.id);
                                          setShowEditModal(true);
                                          setOpenMenuId(null);
                                        }}
                                        className="block w-full px-4 py-2 text-left text-sm text-[var(--foreground)] transition hover:bg-[var(--panel)]"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => { void handleDeleteComment(reply.id, comment.id); setOpenMenuId(null); }}
                                        className="block w-full px-4 py-2 text-left text-sm text-red-500 transition hover:bg-[var(--panel)]"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <p className="mt-1 text-xs text-[var(--foreground)]">{reply.content}</p>

                          <div className="mt-2 flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => void handleLikeComment(reply, comment.id)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
                                reply.isLikedByCurrentUser
                                  ? "bg-rose-100 text-rose-600"
                                  : "text-[var(--muted-foreground)] hover:bg-white"
                              }`}
                            >
                              <Heart size={13} className={reply.isLikedByCurrentUser ? "fill-rose-600" : ""} />
                              {reply.likesCount}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {editingComment && (
        <EditCommentModal
          comment={editingComment}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingCommentId(null);
          }}
          onSave={async () => {
            setShowEditModal(false);
            setEditingCommentId(null);
            setRepliesByParent({});
            setExpandedReplies({});
            await loadComments();
          }}
        />
      )}
    </section>
  );
}
