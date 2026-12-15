import { Search, X } from 'lucide-react';
import { formatPublicationDate } from '../shared/blogLogic';
import { CATEGORIES, type PostSummary } from '../shared/types';
import { CoverMedia } from './CoverMedia';

interface HomeViewProps {
  posts: PostSummary[];
  loading: boolean;
  error: string;
  activeCategory: string;
  searchQuery: string;
  onCategoryChange: (category: string) => void;
  onSearchChange: (query: string) => void;
  onSelectPost: (postId: number) => void;
  onRetry: () => void;
  onClearFilters: () => void;
}

const FILTER_TABS = ['All', ...CATEGORIES] as const;

export function HomeView({
  posts,
  loading,
  error,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onSelectPost,
  onRetry,
  onClearFilters,
}: HomeViewProps) {
  const isFiltered = activeCategory !== 'All' || searchQuery.trim().length > 0;
  const leadPost = !isFiltered ? posts[0] : undefined;
  const secondaryPosts = !isFiltered ? posts.slice(1, 4) : [];
  const archivePosts = !isFiltered ? posts.slice(4) : posts;

  return (
    <main className="mx-auto max-w-6xl px-6 pb-20 pt-10 lg:px-8 lg:pt-14">
      {/* Tier 1: Lead Story (shown when browsing the front page unfiltered) */}
      {!loading && !error && leadPost && (
        <section aria-label="Featured story" className="border-b border-[#E4E4E7] pb-12 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#1E3A8A]">
                {leadPost.category}
              </p>
              <h1 className="mt-3 font-serif text-[clamp(2rem,3.6vw,3.125rem)] font-medium leading-[1.1] tracking-tight text-[#18181B]">
                <button
                  type="button"
                  onClick={() => onSelectPost(leadPost.id)}
                  className="text-left transition-colors duration-150 hover:text-[#1E3A8A]"
                >
                  {leadPost.title}
                </button>
              </h1>
              <p className="mt-5 text-base leading-relaxed text-[#52525B] max-w-[46ch]">
                {leadPost.excerpt}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#71717A] tabular-nums">
                <span className="font-medium text-[#18181B] whitespace-nowrap">
                  {leadPost.authorName}
                </span>
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span aria-hidden="true">·</span>
                  <span>{formatPublicationDate(leadPost.createdAt)}</span>
                </span>
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span aria-hidden="true">·</span>
                  <span>{leadPost.readingTimeMinutes} min read</span>
                </span>
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span aria-hidden="true">·</span>
                  <span>
                    {leadPost.commentCount} {leadPost.commentCount === 1 ? 'comment' : 'comments'}
                  </span>
                </span>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onSelectPost(leadPost.id)}
                  className="rounded-md bg-[#18181B] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E3A8A] whitespace-nowrap"
                >
                  Read essay
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <button
                type="button"
                onClick={() => onSelectPost(leadPost.id)}
                className="group block h-full w-full overflow-hidden rounded-lg text-left focus-visible:outline-offset-4"
                aria-label={`Read "${leadPost.title}"`}
              >
                <CoverMedia
                  src={leadPost.coverImage}
                  alt={leadPost.coverCaption || leadPost.title}
                  title={leadPost.title}
                  category={leadPost.category}
                  className="aspect-[16/10] w-full lg:h-full lg:aspect-auto lg:min-h-[380px]"
                />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <section
        aria-label="Browse articles"
        className={`flex flex-col gap-4 border-b border-[#E4E4E7] py-6 sm:flex-row sm:items-center sm:justify-between ${
          leadPost ? '' : 'pt-0'
        }`}
      >
        <div
          role="tablist"
          aria-label="Filter stories by category"
          className="flex flex-nowrap items-center gap-1 overflow-x-auto rounded-lg bg-[#F7F7F6] p-1"
        >
          {FILTER_TABS.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat)}
                className={`rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
            aria-hidden="true"
          />
          <label htmlFor="story-search" className="sr-only">
            Search articles
          </label>
          <input
            id="story-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search titles or authors…"
            className="w-full rounded-md border border-[#E4E4E7] bg-white py-2 pl-9 pr-8 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[#71717A] hover:text-[#18181B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Loading State */}
      {loading && (
        <div className="py-16" aria-busy="true" aria-label="Loading stories">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="animate-pulse space-y-3">
                <div className="aspect-[4/3] rounded-lg bg-[#F4F3F0]" />
                <div className="h-3 w-20 rounded bg-[#F4F3F0]" />
                <div className="h-6 w-4/5 rounded bg-[#F4F3F0]" />
                <div className="h-4 w-full rounded bg-[#F4F3F0]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="py-16 text-center">
          <p className="text-sm text-[#991B1B]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-md border border-[#D4D4D8] px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-[#F7F7F6]"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && posts.length === 0 && (
        <div className="py-20 text-center">
          <h2 className="font-serif text-2xl font-medium text-[#18181B]">No matching stories</h2>
          <p className="mt-2 text-sm text-[#52525B]">
            Try another category or broaden your search query.
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-5 rounded-md border border-[#D4D4D8] px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-[#F7F7F6]"
            >
              Show all stories
            </button>
          )}
        </div>
      )}

      {/* Tier 2: Secondary Features Grid */}
      {!loading && !error && secondaryPosts.length > 0 && (
        <section aria-label="Recent dispatches" className="border-b border-[#E4E4E7] py-12">
          <div className="mb-7 flex items-baseline justify-between">
            <h2 className="font-serif text-2xl font-medium tracking-tight text-[#18181B]">
              Recent Dispatches
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">
              {secondaryPosts.length} featured
            </span>
          </div>
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-3">
            {secondaryPosts.map((post) => (
              <article key={post.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectPost(post.id)}
                  className="block w-full overflow-hidden rounded-lg text-left"
                  aria-label={`Read "${post.title}"`}
                >
                  <CoverMedia
                    src={post.coverImage}
                    alt={post.coverCaption || post.title}
                    title={post.title}
                    category={post.category}
                    className="aspect-[4/3] w-full"
                  />
                </button>
                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#71717A] tabular-nums">
                    <span className="font-medium text-[#1E3A8A]">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.readingTimeMinutes} min read</span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-medium leading-snug tracking-tight text-[#18181B]">
                    <button
                      type="button"
                      onClick={() => onSelectPost(post.id)}
                      className="text-left transition-colors duration-150 hover:text-[#1E3A8A]"
                    >
                      {post.title}
                    </button>
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#52525B]">
                    {post.excerpt}
                  </p>
                  <div className="mt-auto pt-4 flex items-center gap-2 text-xs text-[#71717A] tabular-nums">
                    <span className="text-[#18181B]">{post.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPublicationDate(post.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tier 3: Archive List / Filtered Results */}
      {!loading && !error && archivePosts.length > 0 && (
        <section aria-label={isFiltered ? 'Filtered stories' : 'From the archive'} className="pt-12">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-serif text-2xl font-medium tracking-tight text-[#18181B]">
              {isFiltered
                ? activeCategory === 'All'
                  ? 'Search Results'
                  : activeCategory
                : 'From the Archive'}
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">
              {archivePosts.length} {archivePosts.length === 1 ? 'story' : 'stories'}
            </span>
          </div>

          <div className="divide-y divide-[#E4E4E7] border-t border-b border-[#E4E4E7]">
            {archivePosts.map((post) => (
              <article
                key={post.id}
                className="flex flex-col gap-3 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A] tabular-nums">
                    <span className="font-medium text-[#1E3A8A]">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.readingTimeMinutes} min read</span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-xl font-medium leading-snug text-[#18181B]">
                    <button
                      type="button"
                      onClick={() => onSelectPost(post.id)}
                      className="text-left transition-colors duration-150 hover:text-[#1E3A8A]"
                    >
                      {post.title}
                    </button>
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">{post.excerpt}</p>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs text-[#71717A] tabular-nums sm:flex-col sm:items-end sm:gap-1">
                  <span>{formatPublicationDate(post.createdAt)}</span>
                  <span>
                    {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
