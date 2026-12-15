import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './components/HomeView';
import { MyStoriesView } from './components/MyStoriesView';
import { PostEditorView } from './components/PostEditorView';
import { PostReaderView } from './components/PostReaderView';
import { TopBar, type NavTarget } from './components/TopBar';
import { api, ApiError } from './lib/api';
import type { PostDetail, PostSummary, User } from './shared/types';

type ViewState =
  | { name: 'home' }
  | { name: 'post'; postId: number }
  | { name: 'editor'; editingPost: PostDetail | null }
  | { name: 'my-stories' };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewState>({ name: 'home' });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Feed state
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [postsError, setPostsError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Load current session once
  useEffect(() => {
    api
      .getMe()
      .then(({ user: current }) => setUser(current))
      .catch(() => setUser(null));
  }, []);

  const fetchPosts = useCallback(async (category: string, search: string) => {
    setLoadingPosts(true);
    setPostsError('');
    try {
      const { posts: fetched } = await api.listPosts({ category, search });
      setPosts(fetched);
    } catch (err) {
      setPostsError(err instanceof ApiError ? err.message : 'Unable to load stories.');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchPosts(activeCategory, searchQuery);
    }, searchQuery ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [activeCategory, searchQuery, fetchPosts]);

  const handleNavigate = (target: NavTarget) => {
    if (target === 'my-stories') {
      if (!user) {
        setAuthModalOpen(true);
        return;
      }
      setView({ name: 'my-stories' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextCategory =
      target === 'home'
        ? 'All'
        : target.charAt(0).toUpperCase() + target.slice(1);
    setActiveCategory(nextCategory);
    setView({ name: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeNav: NavTarget =
    view.name === 'my-stories'
      ? 'my-stories'
      : activeCategory === 'Essays'
      ? 'essays'
      : activeCategory === 'Engineering'
      ? 'engineering'
      : activeCategory === 'Design'
      ? 'design'
      : activeCategory === 'Culture'
      ? 'culture'
      : 'home';

  const handleWrite = () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setView({ name: 'editor', editingPost: null });
    window.scrollTo({ top: 0 });
  };

  const handleEditById = async (postId: number) => {
    try {
      const { post } = await api.getPost(postId);
      setView({ name: 'editor', editingPost: post });
      window.scrollTo({ top: 0 });
    } catch {
      setView({ name: 'post', postId });
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local user state even if server session already expired
    }
    setUser(null);
    if (view.name === 'my-stories' || view.name === 'editor') {
      setView({ name: 'home' });
    }
  };

  const refreshFeed = () => {
    void fetchPosts(activeCategory, searchQuery);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#18181B]">
      <TopBar
        activeNav={activeNav}
        user={user}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
        onWrite={handleWrite}
        onLogout={() => void handleLogout()}
      />

      <div className="flex-1">
        {view.name === 'home' && (
          <HomeView
            posts={posts}
            loading={loadingPosts}
            error={postsError}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            onCategoryChange={setActiveCategory}
            onSearchChange={setSearchQuery}
            onSelectPost={(postId) => {
              setView({ name: 'post', postId });
              window.scrollTo({ top: 0 });
            }}
            onRetry={refreshFeed}
            onClearFilters={() => {
              setActiveCategory('All');
              setSearchQuery('');
            }}
          />
        )}

        {view.name === 'post' && (
          <PostReaderView
            postId={view.postId}
            user={user}
            onBack={() => {
              setView({ name: 'home' });
              refreshFeed();
            }}
            onEdit={(post) => {
              setView({ name: 'editor', editingPost: post });
              window.scrollTo({ top: 0 });
            }}
            onDeleted={() => {
              setView({ name: 'home' });
              refreshFeed();
            }}
            onRequireAuth={() => setAuthModalOpen(true)}
            onCommentCountChanged={refreshFeed}
          />
        )}

        {view.name === 'editor' && (
          <PostEditorView
            initialPost={view.editingPost}
            onCancel={() => {
              if (view.editingPost) {
                setView({ name: 'post', postId: view.editingPost.id });
              } else {
                setView({ name: 'home' });
              }
            }}
            onSaved={(savedPost) => {
              refreshFeed();
              setView({ name: 'post', postId: savedPost.id });
              window.scrollTo({ top: 0 });
            }}
          />
        )}

        {view.name === 'my-stories' && user && (
          <MyStoriesView
            user={user}
            onSelectPost={(postId) => {
              setView({ name: 'post', postId });
              window.scrollTo({ top: 0 });
            }}
            onEditPost={(postId) => void handleEditById(postId)}
            onNewPost={handleWrite}
            onLogout={() => void handleLogout()}
            onChanged={refreshFeed}
          />
        )}
      </div>

      <footer className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-[#71717A] sm:flex-row sm:items-center lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-serif text-sm font-medium text-[#18181B]">Folio Press</span>
            <span aria-hidden="true">·</span>
            <span>Independent essays and technical writing</span>
          </div>
          <div className="flex items-center gap-5">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNavigate('my-stories')}
                  className="hover:text-[#18181B]"
                >
                  My Stories
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="hover:text-[#18181B]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hover:text-[#18181B]"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
        }}
      />
    </div>
  );
}
