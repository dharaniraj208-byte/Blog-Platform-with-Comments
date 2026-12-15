import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { calculateReadingTime, countWords, validatePostInput } from '../shared/blogLogic';
import { CATEGORIES, type PostDetail } from '../shared/types';

interface PostEditorViewProps {
  initialPost: PostDetail | null;
  onCancel: () => void;
  onSaved: (post: PostDetail) => void;
}

const CURATED_COVERS = [
  { label: 'No cover', url: '' },
  {
    label: 'Reading Room',
    url: '/src/assets/images/cover_architecture_light_1797315270191.jpg',
  },
  {
    label: 'Writer Desk',
    url: '/src/assets/images/cover_analog_workspace_1797315270800.jpg',
  },
  {
    label: 'Letterpress',
    url: '/src/assets/images/cover_typography_press_1797315269827.jpg',
  },
  {
    label: 'Coastal Studio',
    url: '/src/assets/images/cover_coastal_studio_1797315269361.jpg',
  },
] as const;

export function PostEditorView({ initialPost, onCancel, onSaved }: PostEditorViewProps) {
  const isEditing = Boolean(initialPost);

  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? '');
  const [category, setCategory] = useState<string>(initialPost?.category ?? 'Essays');
  const [coverImage, setCoverImage] = useState(initialPost?.coverImage ?? '');
  const [coverCaption, setCoverCaption] = useState(initialPost?.coverCaption ?? '');
  const [body, setBody] = useState(initialPost?.body ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const words = countWords(body);
  const readTime = calculateReadingTime(body);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    const check = validatePostInput({
      title,
      excerpt,
      body,
      category,
      coverImage,
      coverCaption,
    });
    if (!check.ok || !check.data) {
      setFieldErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      const response = isEditing && initialPost
        ? await api.updatePost(initialPost.id, check.data)
        : await api.createPost(check.data);
      onSaved(response.post);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        setFieldErrors(err.errors);
      } else {
        setFormError('Unable to save your story right now.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-6 pb-24 pt-10 lg:px-8">
      <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-5">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Cancel
        </button>

        <div className="text-xs text-[#71717A] tabular-nums">
          {words} {words === 1 ? 'word' : 'words'} · {readTime} min read
        </div>
      </div>

      <div className="pt-8">
        <h1 className="font-serif text-3xl font-medium tracking-tight text-[#18181B]">
          {isEditing ? 'Edit story' : 'Write a new story'}
        </h1>
        <p className="mt-1.5 text-sm text-[#52525B]">
          Use blank lines for paragraphs, <span className="font-mono text-xs">## Heading</span> for
          section titles, and <span className="font-mono text-xs">&gt; Quote</span> for pull quotes.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="post-title" className="block text-sm font-medium text-[#18181B]">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your story a clear, memorable headline"
              className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-4 py-3 font-serif text-xl text-[#18181B] placeholder:font-sans placeholder:text-sm placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="post-excerpt" className="block text-sm font-medium text-[#18181B]">
                Summary
              </label>
              <input
                id="post-excerpt"
                type="text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="One or two sentences introducing the piece"
                className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
              />
              {fieldErrors.excerpt && (
                <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.excerpt}</p>
              )}
            </div>

            <div>
              <label htmlFor="post-category" className="block text-sm font-medium text-[#18181B]">
                Category
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#1E3A8A] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.category}</p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#18181B]">Cover photograph</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {CURATED_COVERS.map((preset) => {
                const selected = coverImage === preset.url;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCoverImage(preset.url)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#1E3A8A] bg-[#1E3A8A]/5 text-[#1E3A8A]'
                        : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#D4D4D8] hover:text-[#18181B]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="post-cover-url" className="sr-only">
                  Custom cover image URL
                </label>
                <input
                  id="post-cover-url"
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="Or paste an https:// image URL"
                  className="w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
                />
                {fieldErrors.coverImage && (
                  <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.coverImage}</p>
                )}
              </div>
              <div>
                <label htmlFor="post-cover-caption" className="sr-only">
                  Image caption
                </label>
                <input
                  id="post-cover-caption"
                  type="text"
                  value={coverCaption}
                  onChange={(e) => setCoverCaption(e.target.value)}
                  placeholder="Optional caption below the photograph"
                  className="w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
                />
                {fieldErrors.coverCaption && (
                  <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.coverCaption}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="post-body" className="block text-sm font-medium text-[#18181B]">
              Article body
            </label>
            <textarea
              id="post-body"
              rows={14}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your essay here..."
              className="mt-1.5 w-full resize-y rounded-md border border-[#D4D4D8] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
            />
            {fieldErrors.body && (
              <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.body}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E4E4E7] pt-6">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-[#D4D4D8] px-4 py-2 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#1E3A8A] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-60"
            >
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Publish story'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
