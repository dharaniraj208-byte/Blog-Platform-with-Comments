import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  calculateReadingTime,
  isValidCategory,
  slugifyTitle,
  validateCommentInput,
  validateLoginInput,
  validatePostInput,
  validateRegisterInput,
} from './src/shared/blogLogic.ts';
import type { User } from './src/shared/types.ts';
import {
  SESSION_TTL_MS,
  clearSessionCookie,
  extractSessionToken,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  setSessionCookie,
  verifyCsrfOrigin,
  verifyPassword,
} from './server/auth.ts';
import {
  getDb,
  getPostDetailById,
  mapCommentRow,
  mapPostSummaryRow,
  mapUserRow,
} from './server/db.ts';

interface AuthenticatedRequest extends Request {
  currentUser?: User;
  sessionTokenHash?: string;
}

const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  const db = getDb();
  const app = express();

  app.set('trust proxy', true);
  app.use(express.json({ limit: '256kb' }));

  // Clean up expired sessions on startup
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());

  // Security headers & CSRF check for cookie-authenticated mutations
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Cross-origin request rejected.' });
      return;
    }
    next();
  });

  // Attach authenticated user if a valid session token is present
  app.use('/api', (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const token = extractSessionToken(req);
    if (!token) {
      next();
      return;
    }
    const tokenHash = hashSessionToken(token);
    const nowIso = new Date().toISOString();
    const row = db
      .prepare(
        `
        SELECT u.id, u.name, u.email, u.bio, u.created_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?
      `
      )
      .get(tokenHash, nowIso) as Record<string, unknown> | undefined;

    if (row) {
      req.currentUser = mapUserRow(row);
      req.sessionTokenHash = tokenHash;
    }
    next();
  });

  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Please sign in to perform this action.' });
      return;
    }
    next();
  };

  function createSession(userId: number, res: Response): string {
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    db.prepare(
      'INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(userId, tokenHash, expiresIso, nowIso);

    setSessionCookie(res, rawToken);
    return rawToken;
  }

  function parseNumericId(raw: string): number | null {
    if (!/^\d+$/.test(raw)) return null;
    const id = Number(raw);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  // --- Auth Routes ---

  app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.currentUser ?? null });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const validation = validateRegisterInput(req.body ?? {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Please fix the highlighted fields.', errors: validation.errors });
      return;
    }

    const { name, email, password, bio } = validation.data;
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({
        error: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' },
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const passwordHash = hashPassword(password);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, bio, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, bio ?? '', nowIso);

    const userId = Number(result.lastInsertRowid);
    const userRow = db
      .prepare('SELECT id, name, email, bio, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown>;

    createSession(userId, res);
    res.status(201).json({ user: mapUserRow(userRow) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const validation = validateLoginInput(req.body ?? {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Please enter a valid email and password.', errors: validation.errors });
      return;
    }

    const { email, password } = validation.data;
    const userRow = db
      .prepare('SELECT id, name, email, bio, password_hash, created_at FROM users WHERE email = ?')
      .get(email) as Record<string, unknown> | undefined;

    if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }

    createSession(Number(userRow.id), res);
    res.json({ user: mapUserRow(userRow) });
  });

  app.post('/api/auth/logout', (req: AuthenticatedRequest, res: Response) => {
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // --- Post Routes ---

  app.get('/api/posts', (req: AuthenticatedRequest, res: Response) => {
    const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const searchParam = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const authorParam = typeof req.query.author === 'string' ? req.query.author.trim() : '';

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (categoryParam && categoryParam !== 'All' && isValidCategory(categoryParam)) {
      conditions.push('p.category = ?');
      params.push(categoryParam);
    }

    if (searchParam) {
      const likeTerm = `%${searchParam.slice(0, 120)}%`;
      conditions.push('(p.title LIKE ? OR p.excerpt LIKE ? OR p.body LIKE ? OR u.name LIKE ?)');
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    if (authorParam === 'me') {
      if (!req.currentUser) {
        res.status(401).json({ error: 'Sign in to view your published stories.' });
        return;
      }
      conditions.push('p.author_id = ?');
      params.push(req.currentUser.id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `
        SELECT
          p.id, p.title, p.slug, p.excerpt, p.category,
          p.cover_image, p.cover_caption, p.author_id,
          p.reading_time_minutes, p.created_at, p.updated_at,
          u.name AS author_name, u.bio AS author_bio,
          (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
        FROM posts p
        JOIN users u ON u.id = p.author_id
        ${whereClause}
        ORDER BY p.created_at DESC, p.id DESC
      `
      )
      .all(...params) as Record<string, unknown>[];

    res.json({ posts: rows.map(mapPostSummaryRow) });
  });

  app.get('/api/posts/:id', (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid article ID.' });
      return;
    }
    const post = getPostDetailById(db, id);
    if (!post) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json({ post });
  });

  app.post('/api/posts', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const validation = validatePostInput(req.body ?? {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Please fix the highlighted fields.', errors: validation.errors });
      return;
    }

    const { title, excerpt, body, category, coverImage, coverCaption } = validation.data;
    const nowIso = new Date().toISOString();
    const readingTime = calculateReadingTime(body);
    const slug = slugifyTitle(title);

    const result = db
      .prepare(
        `
        INSERT INTO posts (
          author_id, title, slug, excerpt, body, category,
          cover_image, cover_caption, reading_time_minutes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(
        req.currentUser!.id,
        title,
        slug,
        excerpt,
        body,
        category,
        coverImage,
        coverCaption,
        readingTime,
        nowIso,
        nowIso
      );

    const post = getPostDetailById(db, Number(result.lastInsertRowid));
    res.status(201).json({ post });
  });

  app.put('/api/posts/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid article ID.' });
      return;
    }

    const existing = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(id) as
      | { id: number; author_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    if (existing.author_id !== req.currentUser!.id) {
      res.status(403).json({ error: 'You can only edit stories that you authored.' });
      return;
    }

    const validation = validatePostInput(req.body ?? {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Please fix the highlighted fields.', errors: validation.errors });
      return;
    }

    const { title, excerpt, body, category, coverImage, coverCaption } = validation.data;
    const nowIso = new Date().toISOString();
    const readingTime = calculateReadingTime(body);
    const slug = slugifyTitle(title);

    db.prepare(
      `
      UPDATE posts
      SET title = ?, slug = ?, excerpt = ?, body = ?, category = ?,
          cover_image = ?, cover_caption = ?, reading_time_minutes = ?, updated_at = ?
      WHERE id = ?
    `
    ).run(title, slug, excerpt, body, category, coverImage, coverCaption, readingTime, nowIso, id);

    const post = getPostDetailById(db, id);
    res.json({ post });
  });

  app.delete('/api/posts/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid article ID.' });
      return;
    }

    const existing = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(id) as
      | { id: number; author_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    if (existing.author_id !== req.currentUser!.id) {
      res.status(403).json({ error: 'You can only delete stories that you authored.' });
      return;
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // --- Comment Routes ---

  app.post('/api/posts/:id/comments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const postId = parseNumericId(String(req.params.id));
    if (!postId) {
      res.status(400).json({ error: 'Invalid article ID.' });
      return;
    }

    const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!postExists) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const validation = validateCommentInput(req.body ?? {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: validation.errors.body || 'Invalid comment.', errors: validation.errors });
      return;
    }

    const nowIso = new Date().toISOString();
    const result = db
      .prepare('INSERT INTO comments (post_id, author_id, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(postId, req.currentUser!.id, validation.data.body, nowIso, nowIso);

    const row = db
      .prepare(
        `
        SELECT c.id, c.post_id, c.author_id, c.body, c.created_at, c.updated_at, u.name AS author_name
        FROM comments c
        JOIN users u ON u.id = c.author_id
        WHERE c.id = ?
      `
      )
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({ comment: mapCommentRow(row) });
  });

  app.put('/api/comments/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid comment ID.' });
      return;
    }

    const existing = db.prepare('SELECT id, author_id FROM comments WHERE id = ?').get(id) as
      | { id: number; author_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (existing.author_id !== req.currentUser!.id) {
      res.status(403).json({ error: 'You can only edit your own comments.' });
      return;
    }

    const validation = validateCommentInput(req.body ?? {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: validation.errors.body || 'Invalid comment.', errors: validation.errors });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare('UPDATE comments SET body = ?, updated_at = ? WHERE id = ?').run(
      validation.data.body,
      nowIso,
      id
    );

    const row = db
      .prepare(
        `
        SELECT c.id, c.post_id, c.author_id, c.body, c.created_at, c.updated_at, u.name AS author_name
        FROM comments c
        JOIN users u ON u.id = c.author_id
        WHERE c.id = ?
      `
      )
      .get(id) as Record<string, unknown>;

    res.json({ comment: mapCommentRow(row) });
  });

  app.delete('/api/comments/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid comment ID.' });
      return;
    }

    const existing = db
      .prepare(
        `
        SELECT c.id, c.author_id, p.author_id AS post_author_id
        FROM comments c
        JOIN posts p ON p.id = c.post_id
        WHERE c.id = ?
      `
      )
      .get(id) as { id: number; author_id: number; post_author_id: number } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }

    const userId = req.currentUser!.id;
    if (existing.author_id !== userId && existing.post_author_id !== userId) {
      res.status(403).json({ error: 'You do not have permission to delete this comment.' });
      return;
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Catch unknown /api routes cleanly
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in dev, static dist in production
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folio Press server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Folio Press server:', err);
  process.exit(1);
});
