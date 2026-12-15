import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import {
  formatPublicationDate,
  formatRelativeTime,
  getInitials,
  parseArticleBlocks,
  validateCommentInput,
} from '../shared/blogLogic';
import type { CommentItem, PostDetail, User } from '../shared/types';
import { CoverMedia } from './CoverMedia';

interface PostReaderViewProps {
  postId: number;
  user: User | null;
  onBack: () => void;
  onEdit: (post: PostDetail) => void;
  onDeleted: () => void;
  onRequireAuth: () => void;
  onCommentCountChanged?: () => void;
}

export function PostReaderView({
  postId,
  user,
  onBack,
  onEdit,
  onDeleted,
  onRequireAuth,
  onCommentCountChanged,
}: PostReaderViewProps) {
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scrollProgress, setScrollProgress] = useState(0);

  // Post delete inline confirmation
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);

  // New comment state
  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Editing an existing comment
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentBody, setEditingCommentBody] = useState('');
  const [editingCommentError, setEditingCommentError] = useState('');
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setConfirmDeletePost(false);
    setEditingCommentId(null);

    api
      .getPost(postId)
      .then(({ post: fetched }) => {
        if (!active) return;
        setPost(fetched);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load this story.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [postId]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [post]);

  const blocks = useMemo(() => (post ? parseArticleBlocks(post.body) : []), [post]);

  const isPostOwner = Boolean(user && post && user.id === post.authorId);

  const handleDeletePost = async () => {
    if (!post) return;
    setDeletingPost(true);
    setError('');
    try {
      await api.deletePost(post.id);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete story.');
      setDeletingPost(false);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!post) return;
    if (!user) {
      onRequireAuth();
      return;
    }

    setCommentError('');
    const check = validateCommentInput({ body: commentBody });
    if (!check.ok || !check.data) {
      setCommentError(check.errors.body || 'Please enter a valid comment.');
      return;
    }

    setSubmittingComment(true);
    try {
      const { comment } = await api.createComment(post.id, check.data.body);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              commentCount: prev.commentCount + 1,
              comments: [...prev.comments, comment],
            }
          : prev
      );
      setCommentBody('');
      onCommentCountChanged?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onRequireAuth();
      } else {
        setCommentError(err instanceof ApiError ? err.message : 'Could not post your comment.');
      }
    } finally {
      setSubmittingComment(false);
    }
  };

  const startEditComment = (comment: CommentItem) => {
    setEditingCommentId(comment.id);
    setEditingCommentBody(comment.body);
    setEditingCommentError('');
  };

  const handleSaveCommentEdit = async (e: FormEvent, commentId: number) => {
    e.preventDefault();
    setEditingCommentError('');
    const check = validateCommentInput({ body: editingCommentBody });
    if (!check.ok || !check.data) {
      setEditingCommentError(check.errors.body || 'Please enter a valid comment.');
      return;
    }

    setSavingCommentEdit(true);
    try {
      const { comment: updated } = await api.updateComment(commentId, check.data.body);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.map((item) => (item.id === updated.id ? updated : item)),
            }
          : prev
      );
      setEditingCommentId(null);
      setEditingCommentBody('');
    } catch (err) {
      setEditingCommentError(err instanceof ApiError ? err.message : 'Unable to save comment.');
    } finally {
      setSavingCommentEdit(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!post) return;
    try {
      await api.deleteComment(commentId);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              commentCount: Math.max(0, prev.commentCount - 1),
              comments: prev.comments.filter((item) => item.id !== commentId),
            }
          : prev
      );
      onCommentCountChanged?.();
    } catch (err) {
      setCommentError(err instanceof ApiError ? err.message : 'Unable to delete comment.');
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16" aria-busy="true">
        <div className="animate-pulse space-y-5">
          <div className="h-4 w-28 rounded bg-[#F4F3F0]" />
          <div className="h-12 w-full rounded bg-[#F4F3F0]" />
          <div className="h-6 w-3/4 rounded bg-[#F4F3F0]" />
          <div className="mt-8 aspect-[16/9] w-full rounded-lg bg-[#F4F3F0]" />
        </div>
      </main>
    );
  }

  if (error && !post) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#18181B]">Story unavailable</h1>
        <p className="mt-3 text-sm text-[#52525B]">{error}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 rounded-md border border-[#D4D4D8] px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-[#F7F7F6]"
        >
          Back to journal
        </button>
      </main>
    );
  }

  if (!post) return null;

  return (
    <>
      {/* Subtle reading progress indicator */}
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 top-16 z-30 h-[2px] bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#1E3A8A] transition-[transform] duration-100 ease-out origin-left"
          style={{ transform: `scaleX(${scrollProgress / 100})` }}
        />
      </div>

      <main className="mx-auto max-w-4xl px-6 pb-24 pt-10 lg:px-8">
        {/* Back link & owner controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All stories
          </button>

          {isPostOwner && (
            <div className="flex items-center gap-2">
              {!confirmDeletePost ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(post)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F6]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePost(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#991B1B] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5">
                  <span className="text-xs font-medium text-[#991B1B]">Delete this story?</span>
                  <button
                    type="button"
                    disabled={deletingPost}
                    onClick={handleDeletePost}
                    className="rounded bg-[#991B1B] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-60"
                  >
                    {deletingPost ? 'Deleting…' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePost(false)}
                    className="text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Article Header */}
        <article className="mx-auto max-w-2xl pt-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A] tabular-nums">
            <span className="font-medium text-[#1E3A8A]">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatPublicationDate(post.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{post.readingTimeMinutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>
              {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
            </span>
          </div>

          <h1 className="mt-4 font-serif text-[clamp(2rem,4vw,3rem)] font-medium leading-[1.12] tracking-tight text-[#18181B]">
            {post.title}
          </h1>

          <p className="mt-5 text-lg leading-relaxed text-[#52525B]">{post.excerpt}</p>

          <div className="mt-7 flex items-center gap-3 border-t border-[#E4E4E7] pt-5">
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#18181B] text-xs font-semibold text-white"
            >
              {getInitials(post.authorName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#18181B]">{post.authorName}</p>
              {post.authorBio && (
                <p className="truncate text-xs text-[#71717A]">{post.authorBio}</p>
              )}
            </div>
          </div>
        </article>

        {/* Cover Figure */}
        {post.coverImage && (
          <figure className="mx-auto mt-10 max-w-3xl">
            <CoverMedia
              src={post.coverImage}
              alt={post.coverCaption || post.title}
              title={post.title}
              category={post.category}
              className="aspect-[16/9] w-full rounded-lg"
            />
            {post.coverCaption && (
              <figcaption className="mt-3 font-serif text-xs italic text-[#71717A]">
                {post.coverCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Body Prose (strictly rendered via safe React elements) */}
        <div className="article-prose mx-auto mt-10 max-w-2xl">
          {blocks.map((block, index) => {
            if (block.type === 'heading') {
              return <h2 key={index}>{block.text}</h2>;
            }
            if (block.type === 'quote') {
              return <blockquote key={index}>{block.text}</blockquote>;
            }
            if (block.type === 'code') {
              return (
                <pre key={index}>
                  <code>{block.text}</code>
                </pre>
              );
            }
            return <p key={index}>{block.text}</p>;
          })}
        </div>

        {/* Comments Section */}
        <section
          aria-labelledby="comments-heading"
          className="mx-auto mt-16 max-w-2xl border-t border-[#E4E4E7] pt-10"
        >
          <div className="flex items-baseline justify-between">
            <h2
              id="comments-heading"
              className="font-serif text-2xl font-medium tracking-tight text-[#18181B]"
            >
              Comments
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">
              {post.comments.length} {post.comments.length === 1 ? 'response' : 'responses'}
            </span>
          </div>

          {/* Composer */}
          {user ? (
            <form onSubmit={handleAddComment} className="mt-6" noValidate>
              <label htmlFor="new-comment" className="block text-sm font-medium text-[#18181B]">
                Add a response as <span className="text-[#1E3A8A]">{user.name}</span>
              </label>
              <textarea
                id="new-comment"
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Share a thoughtful question, counterpoint, or note…"
                className="mt-2 w-full resize-y rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
              />
              {commentError && (
                <p role="alert" className="mt-1.5 text-xs text-[#991B1B]">
                  {commentError}
                </p>
              )}
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={submittingComment}
                  className="rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-60"
                >
                  {submittingComment ? 'Posting…' : 'Post comment'}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-lg bg-[#F7F7F6] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[#18181B]">Join the conversation</p>
                <p className="mt-0.5 text-xs text-[#52525B]">
                  Sign in or create an account to leave a comment on this story.
                </p>
              </div>
              <button
                type="button"
                onClick={onRequireAuth}
                className="rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554] whitespace-nowrap shrink-0"
              >
                Sign in to comment
              </button>
            </div>
          )}

          {/* Comment List */}
          <div className="mt-10 divide-y divide-[#E4E4E7]">
            {post.comments.length === 0 ? (
              <p className="py-6 text-sm text-[#71717A]">
                No comments yet. Be the first reader to respond.
              </p>
            ) : (
              post.comments.map((comment) => {
                const isCommentOwner = Boolean(user && user.id === comment.authorId);
                const canDelete = isCommentOwner || isPostOwner;
                const isEditing = editingCommentId === comment.id;

                return (
                  <div key={comment.id} className="py-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4F3F0] text-[11px] font-semibold text-[#27272A]"
                        >
                          {getInitials(comment.authorName)}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#71717A]">
                          <span className="font-semibold text-[#18181B]">{comment.authorName}</span>
                          {comment.authorId === post.authorId && (
                            <span className="text-[#1E3A8A]">Author</span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(comment.createdAt)}</span>
                          {comment.updatedAt !== comment.createdAt && (
                            <span className="italic">(edited)</span>
                          )}
                        </div>
                      </div>

                      {!isEditing && (isCommentOwner || canDelete) && (
                        <div className="flex items-center gap-3 text-xs shrink-0">
                          {isCommentOwner && (
                            <button
                              type="button"
                              onClick={() => startEditComment(comment)}
                              className="text-[#52525B] hover:text-[#18181B]"
                              aria-label={`Edit comment by ${comment.authorName}`}
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              className="text-[#991B1B] hover:underline"
                              aria-label={`Delete comment by ${comment.authorName}`}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveCommentEdit(e, comment.id)}
                        className="mt-3 pl-11"
                        noValidate
                      >
                        <label htmlFor={`edit-comment-${comment.id}`} className="sr-only">
                          Edit comment
                        </label>
                        <textarea
                          id={`edit-comment-${comment.id}`}
                          rows={3}
                          value={editingCommentBody}
                          onChange={(e) => setEditingCommentBody(e.target.value)}
                          className="w-full resize-y rounded-md border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#1E3A8A] focus:outline-none"
                        />
                        {editingCommentError && (
                          <p className="mt-1 text-xs text-[#991B1B]">{editingCommentError}</p>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={savingCommentEdit}
                            className="rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                          >
                            {savingCommentEdit ? 'Saving…' : 'Save changes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCommentId(null)}
                            className="rounded-md px-3 py-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="mt-2.5 pl-11 text-sm leading-relaxed text-[#27272A] whitespace-pre-wrap">
                        {comment.body}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>
    </>
  );
}
