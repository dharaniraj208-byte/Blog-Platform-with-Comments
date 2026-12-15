export const CATEGORIES = ['Essays', 'Engineering', 'Design', 'Culture'] as const;
export type PostCategory = (typeof CATEGORIES)[number];

export interface User {
  id: number;
  name: string;
  email: string;
  bio: string;
  createdAt: string;
}

export interface CommentItem {
  id: number;
  postId: number;
  authorId: number;
  authorName: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  category: PostCategory;
  coverImage: string;
  coverCaption: string;
  authorId: number;
  authorName: string;
  authorBio: string;
  readingTimeMinutes: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PostDetail extends PostSummary {
  body: string;
  comments: CommentItem[];
}

export interface PostInput {
  title: string;
  excerpt: string;
  body: string;
  category: string;
  coverImage?: string;
  coverCaption?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  bio?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CommentInput {
  body: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: Record<string, string>;
}
