import {
  CATEGORIES,
  type CommentInput,
  type LoginInput,
  type PostCategory,
  type PostInput,
  type RegisterInput,
  type ValidationResult,
} from './types';

export const LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 60,
  BIO_MAX: 240,
  EMAIL_MAX: 160,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  TITLE_MIN: 5,
  TITLE_MAX: 120,
  EXCERPT_MIN: 12,
  EXCERPT_MAX: 260,
  BODY_MIN: 40,
  BODY_MAX: 20000,
  CAPTION_MAX: 180,
  COMMENT_MIN: 2,
  COMMENT_MAX: 2000,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidCategory(value: string): value is PostCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function sanitizeImageUrl(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
  return base || 'untitled-story';
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function calculateReadingTime(text: string): number {
  const words = countWords(text);
  if (words === 0) return 1;
  return Math.max(1, Math.ceil(words / 220));
}

export function formatPublicationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSeconds = Math.floor((nowMs - date.getTime()) / 1000);
  if (diffSeconds < 45) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatPublicationDate(iso);
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function validateRegisterInput(input: Partial<RegisterInput>): ValidationResult<RegisterInput> {
  const errors: Record<string, string> = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const bio = typeof input.bio === 'string' ? input.bio.trim() : '';

  if (name.length < LIMITS.NAME_MIN || name.length > LIMITS.NAME_MAX) {
    errors.name = `Name must be between ${LIMITS.NAME_MIN} and ${LIMITS.NAME_MAX} characters.`;
  }
  if (!email || email.length > LIMITS.EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (password.length < LIMITS.PASSWORD_MIN || password.length > LIMITS.PASSWORD_MAX) {
    errors.password = `Password must be at least ${LIMITS.PASSWORD_MIN} characters.`;
  }
  if (bio.length > LIMITS.BIO_MAX) {
    errors.bio = `Bio must be ${LIMITS.BIO_MAX} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, data: { name, email, password, bio }, errors: {} };
}

export function validateLoginInput(input: Partial<LoginInput>): ValidationResult<LoginInput> {
  const errors: Record<string, string> = {};
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!email || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Please enter your password.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, data: { email, password }, errors: {} };
}

export function validatePostInput(input: Partial<PostInput>): ValidationResult<{
  title: string;
  excerpt: string;
  body: string;
  category: PostCategory;
  coverImage: string;
  coverCaption: string;
}> {
  const errors: Record<string, string> = {};
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const excerpt = typeof input.excerpt === 'string' ? input.excerpt.trim() : '';
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  const category = typeof input.category === 'string' ? input.category.trim() : '';
  const rawCover = typeof input.coverImage === 'string' ? input.coverImage.trim() : '';
  const coverImage = rawCover ? sanitizeImageUrl(rawCover) : '';
  const coverCaption = typeof input.coverCaption === 'string' ? input.coverCaption.trim() : '';

  if (title.length < LIMITS.TITLE_MIN || title.length > LIMITS.TITLE_MAX) {
    errors.title = `Title must be between ${LIMITS.TITLE_MIN} and ${LIMITS.TITLE_MAX} characters.`;
  }
  if (excerpt.length < LIMITS.EXCERPT_MIN || excerpt.length > LIMITS.EXCERPT_MAX) {
    errors.excerpt = `Summary must be between ${LIMITS.EXCERPT_MIN} and ${LIMITS.EXCERPT_MAX} characters.`;
  }
  if (body.length < LIMITS.BODY_MIN || body.length > LIMITS.BODY_MAX) {
    errors.body = `Article body must be at least ${LIMITS.BODY_MIN} characters.`;
  }
  if (!isValidCategory(category)) {
    errors.category = 'Please choose a valid category.';
  }
  if (rawCover && !coverImage) {
    errors.coverImage = 'Cover image URL must start with http://, https://, or be a curated cover.';
  }
  if (coverCaption.length > LIMITS.CAPTION_MAX) {
    errors.coverCaption = `Caption must be ${LIMITS.CAPTION_MAX} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0 || !isValidCategory(category)) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    data: { title, excerpt, body, category, coverImage, coverCaption },
    errors: {},
  };
}

export function validateCommentInput(input: Partial<CommentInput>): ValidationResult<CommentInput> {
  const errors: Record<string, string> = {};
  const body = typeof input.body === 'string' ? input.body.trim() : '';

  if (body.length < LIMITS.COMMENT_MIN || body.length > LIMITS.COMMENT_MAX) {
    errors.body = `Comment must be between ${LIMITS.COMMENT_MIN} and ${LIMITS.COMMENT_MAX} characters.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, data: { body }, errors: {} };
}

export type ArticleBlock =
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'paragraph'; text: string };

/**
 * Safely parses plain-text / lightweight editorial markup into structured blocks
 * so the frontend renders native React elements without ever using raw HTML injection.
 */
export function parseArticleBlocks(body: string): ArticleBlock[] {
  const normalized = body.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const blocks: ArticleBlock[] = [];
  const codeSegments = normalized.split(/```/);

  for (let i = 0; i < codeSegments.length; i++) {
    const segment = codeSegments[i];
    if (i % 2 === 1) {
      const cleaned = segment.replace(/^[a-zA-Z0-9_-]*\n/, '').trim();
      if (cleaned) {
        blocks.push({ type: 'code', text: cleaned });
      }
      continue;
    }

    const chunks = segment
      .split(/\n{2,}/)
      .map((chunk) => chunk.trim())
      .filter(Boolean);

    for (const chunk of chunks) {
      if (chunk.startsWith('## ')) {
        blocks.push({ type: 'heading', text: chunk.slice(3).trim() });
      } else if (chunk.startsWith('> ')) {
        const quoteText = chunk
          .split('\n')
          .map((line) => line.replace(/^>\s?/, '').trim())
          .join(' ');
        blocks.push({ type: 'quote', text: quoteText });
      } else {
        blocks.push({ type: 'paragraph', text: chunk.replace(/\n+/g, ' ') });
      }
    }
  }

  return blocks;
}
