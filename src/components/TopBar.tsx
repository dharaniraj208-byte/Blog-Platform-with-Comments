import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { User } from '../shared/types';

export type NavTarget = 'home' | 'essays' | 'engineering' | 'design' | 'culture' | 'my-stories';

interface TopBarProps {
  activeNav: NavTarget;
  user: User | null;
  onNavigate: (target: NavTarget) => void;
  onOpenAuth: () => void;
  onWrite: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: NavTarget; label: string }[] = [
  { id: 'home', label: 'Journal' },
  { id: 'essays', label: 'Essays' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'design', label: 'Design' },
  { id: 'culture', label: 'Culture' },
];

export function TopBar({
  activeNav,
  user,
  onNavigate,
  onOpenAuth,
  onWrite,
  onLogout,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: NavTarget) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleNav('home');
          }}
          className="font-serif text-xl font-semibold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
        >
          Folio Press
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'font-semibold text-[#18181B]'
                    : 'font-medium text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#1E3A8A]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
          {user && (
            <button
              type="button"
              onClick={() => handleNav('my-stories')}
              className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors duration-150 ${
                activeNav === 'my-stories'
                  ? 'font-semibold text-[#18181B]'
                  : 'font-medium text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              My Stories
              {activeNav === 'my-stories' && (
                <span
                  className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#1E3A8A]"
                  aria-hidden="true"
                />
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onWrite}
              className="rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#172554] whitespace-nowrap shrink-0"
            >
              Write story
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#172554] whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-md text-[#18181B] hover:bg-[#F7F7F6] md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E4E4E7] bg-white px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`rounded-md px-3 py-2.5 text-left text-sm transition-colors ${
                  activeNav === item.id
                    ? 'bg-[#F7F7F6] font-semibold text-[#18181B]'
                    : 'text-[#52525B] hover:bg-[#F7F7F6] hover:text-[#18181B]'
                }`}
              >
                {item.label}
              </button>
            ))}
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('my-stories')}
                  className={`rounded-md px-3 py-2.5 text-left text-sm transition-colors ${
                    activeNav === 'my-stories'
                      ? 'bg-[#F7F7F6] font-semibold text-[#18181B]'
                      : 'text-[#52525B] hover:bg-[#F7F7F6] hover:text-[#18181B]'
                  }`}
                >
                  My Stories
                </button>
                <div className="mt-2 border-t border-[#E4E4E7] pt-3 flex items-center justify-between px-3">
                  <span className="text-sm text-[#52525B] truncate">{user.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="text-sm font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
                  >
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
