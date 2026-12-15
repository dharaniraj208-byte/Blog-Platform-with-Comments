import { useEffect, useState } from 'react';
import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { formatPublicationDate } from '../shared/blogLogic';
import type { PostSummary, User } from '../shared/types';

interface MyStoriesViewProps {
  user: User;
  onSelectPost: (postId: number) => void;
  onEditPost: (postId: number) => void;
  onNewPost: () => void;
  onLogout: () => void;
  onChanged: () => void;
}

export function MyStoriesView({
  user,
  onSelectPost,
  onEditPost,
  onNewPost,
  onLogout,
  onChanged,
}: MyStoriesViewProps) {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadStories = () => {
    setLoading(true);
    setError('');
    api
      .listPosts({ author: 'me' })
      .then(({ posts: fetched }) => setPosts(fetched))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load stories.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStories();
  }, [user.id]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    setError('');
    try {
      await api.deletePost(id);
      setPosts((prev) => prev.filter((item) => item.id !== id));
      setConfirmId(null);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete story.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-6 pb-24 pt-12 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b border-[#E4E4E7] pb-8 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#18181B]">
            My Stories
          </h1>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Signed in as <span className="font-medium text-[#18181B]">{user.name}</span> ({user.email})
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNewPost}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New story
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] px-3.5 py-2 text-sm font-medium text-[#52525B] transition-colors hover:bg-[#F7F7F6] hover:text-[#18181B]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-sm text-[#71717A]">Loading your stories…</div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="font-serif text-2xl font-medium text-[#18181B]">
            You haven&apos;t published any stories yet
          </h2>
          <p className="mt-2 text-sm text-[#52525B]">
            Draft your first essay or technical note to share it with readers.
          </p>
          <button
            type="button"
            onClick={onNewPost}
            className="mt-6 rounded-md bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554]"
          >
            Write your first story
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4E7] border-b border-[#E4E4E7]">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="max-w-xl">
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
                <h2 className="mt-1.5 font-serif text-xl font-medium text-[#18181B]">
                  <button
                    type="button"
                    onClick={() => onSelectPost(post.id)}
                    className="text-left hover:text-[#1E3A8A]"
                  >
                    {post.title}
                  </button>
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {confirmId === post.id ? (
                  <div className="flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5">
                    <span className="text-xs font-medium text-[#991B1B]">Delete?</span>
                    <button
                      type="button"
                      disabled={deletingId === post.id}
                      onClick={() => handleDelete(post.id)}
                      className="rounded bg-[#991B1B] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-60"
                    >
                      {deletingId === post.id ? 'Deleting…' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onEditPost(post.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F7F7F6]"
                      aria-label={`Edit "${post.title}"`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(post.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:border-[#FECACA] hover:bg-[#FEF2F2]"
                      aria-label={`Delete "${post.title}"`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
