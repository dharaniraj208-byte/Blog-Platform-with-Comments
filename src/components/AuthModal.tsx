import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { validateLoginInput, validateRegisterInput } from '../shared/blogLogic';
import type { User } from '../shared/types';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

export function AuthModal({
  open,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setFieldErrors({});
      setFormError('');
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError('');
  };

  const fillDemoReader = () => {
    setMode('login');
    setEmail('reader@foliopress.dev');
    setPassword('Reader2026!');
    setFieldErrors({});
    setFormError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    if (mode === 'register') {
      const check = validateRegisterInput({ name, email, password, bio });
      if (!check.ok || !check.data) {
        setFieldErrors(check.errors);
        return;
      }
      setSubmitting(true);
      try {
        const { user } = await api.register(check.data);
        onAuthenticated(user);
        onClose();
      } catch (err) {
        if (err instanceof ApiError) {
          setFormError(err.message);
          setFieldErrors(err.errors);
        } else {
          setFormError('Unable to create account right now.');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const check = validateLoginInput({ email, password });
    if (!check.ok || !check.data) {
      setFieldErrors(check.errors);
      return;
    }
    setSubmitting(true);
    try {
      const { user } = await api.login(check.data);
      onAuthenticated(user);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        setFieldErrors(err.errors);
      } else {
        setFormError('Unable to sign in right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        className="relative w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-7 shadow-xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-md text-[#71717A] transition-colors hover:bg-[#F7F7F6] hover:text-[#18181B]"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id="auth-dialog-title"
          className="font-serif text-2xl font-medium tracking-tight text-[#18181B]"
        >
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h2>
        <p className="mt-1.5 text-sm text-[#52525B]">
          {mode === 'login'
            ? 'Sign in to publish stories, edit your drafts, and join the discussion.'
            : 'Join Folio Press to publish essays and comment across the journal.'}
        </p>

        {/* Mode switch */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#F7F7F6] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`rounded-md py-2 text-sm font-medium transition-colors ${
              mode === 'login'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`rounded-md py-2 text-sm font-medium transition-colors ${
              mode === 'register'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
            >
              {formError}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-[#18181B]">
                Full name
              </label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Elena Brooks"
                className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.name}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-[#18181B]">
              Email address
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-[#18181B]">
              Password
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
              className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.password}</p>
            )}
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-bio" className="block text-sm font-medium text-[#18181B]">
                Short bio <span className="font-normal text-[#71717A]">(optional)</span>
              </label>
              <input
                id="auth-bio"
                name="bio"
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Designer, writer, or software engineer"
                className="mt-1.5 w-full rounded-md border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1E3A8A] focus:outline-none"
              />
              {fieldErrors.bio && (
                <p className="mt-1 text-xs text-[#991B1B]">{fieldErrors.bio}</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-md bg-[#1E3A8A] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
              ? 'Sign in'
              : 'Create account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-5 border-t border-[#E4E4E7] pt-4 text-xs text-[#52525B]">
            <p className="flex items-center justify-between gap-2">
              <span>
                Demo account:{' '}
                <span className="font-mono text-[#18181B]">reader@foliopress.dev</span>
              </span>
              <button
                type="button"
                onClick={fillDemoReader}
                className="font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
              >
                Autofill
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
