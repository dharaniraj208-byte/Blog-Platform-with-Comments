import type { CommentItem, PostDetail, PostInput, PostSummary, User } from '../shared/types';

export class ApiError extends Error {
  status: number;
  errors: Record<string, string>;

  constructor(message: string, status: number, errors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'FolioPress',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers,
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const message =
      typeof payload.error === 'string' && payload.error
        ? payload.error
        : `Request failed with status ${response.status}.`;
    const errors =
      payload.errors && typeof payload.errors === 'object'
        ? (payload.errors as Record<string, string>)
        : {};
    throw new ApiError(message, response.status, errors);
  }

  return payload as T;
}

export const api = {
  getMe: () => request<{ user: User | null }>('/api/auth/me'),

  register: (body: { name: string; email: string; password: string; bio?: string }) =>
    request<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  listPosts: (params: { category?: string; search?: string; author?: 'me' } = {}) => {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'All') {
      query.set('category', params.category);
    }
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.author) {
      query.set('author', params.author);
    }
    const qs = query.toString();
    return request<{ posts: PostSummary[] }>(`/api/posts${qs ? `?${qs}` : ''}`);
  },

  getPost: (id: number) => request<{ post: PostDetail }>(`/api/posts/${id}`),

  createPost: (input: PostInput) =>
    request<{ post: PostDetail }>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updatePost: (id: number, input: PostInput) =>
    request<{ post: PostDetail }>(`/api/posts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  deletePost: (id: number) =>
    request<{ ok: boolean }>(`/api/posts/${id}`, {
      method: 'DELETE',
    }),

  createComment: (postId: number, body: string) =>
    request<{ comment: CommentItem }>(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  updateComment: (commentId: number, body: string) =>
    request<{ comment: CommentItem }>(`/api/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify({ body }),
    }),

  deleteComment: (commentId: number) =>
    request<{ ok: boolean }>(`/api/comments/${commentId}`, {
      method: 'DELETE',
    }),
};
