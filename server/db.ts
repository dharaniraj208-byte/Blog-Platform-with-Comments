import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { calculateReadingTime, slugifyTitle } from '../src/shared/blogLogic.ts';
import type { CommentItem, PostCategory, PostDetail, PostSummary, User } from '../src/shared/types.ts';
import { hashPassword } from './auth.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'folio.sqlite');

export const CURATED_COVERS = {
  architecture: '/src/assets/images/cover_architecture_light_1797315270191.jpg',
  workspace: '/src/assets/images/cover_analog_workspace_1797315270800.jpg',
  coastal: '/src/assets/images/cover_coastal_studio_1797315269361.jpg',
  typography: '/src/assets/images/cover_typography_press_1797315269827.jpg',
} as const;

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  initSchema(db);
  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL,
      cover_image TEXT NOT NULL DEFAULT '',
      cover_caption TEXT NOT NULL DEFAULT '',
      reading_time_minutes INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
    CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
  `);
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (row.count > 0) return;

  const now = new Date('2026-12-14T18:00:00.000Z');
  const daysAgo = (days: number, hours = 0) =>
    new Date(now.getTime() - days * 86400000 - hours * 3600000).toISOString();

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, bio, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const claireId = Number(
    insertUser.run(
      'Claire Lindholm',
      'claire@foliopress.dev',
      hashPassword('EditorialPass2026!'),
      'Architectural critic and essayist writing on public spaces, daylight, and civic design.',
      daysAgo(45)
    ).lastInsertRowid
  );

  const marcusId = Number(
    insertUser.run(
      'Marcus Chen',
      'marcus@foliopress.dev',
      hashPassword('SystemsPass2026!'),
      'Principal engineer documenting reliable web APIs, SQLite internals, and calm tooling.',
      daysAgo(38)
    ).lastInsertRowid
  );

  const nadiaId = Number(
    insertUser.run(
      'Nadia Okafor',
      'nadia@foliopress.dev',
      hashPassword('TypographyPass2026!'),
      'Independent book designer exploring editorial grids, letterpress craft, and digital reading.',
      daysAgo(30)
    ).lastInsertRowid
  );

  const readerId = Number(
    insertUser.run(
      'Jordan Patel',
      'reader@foliopress.dev',
      hashPassword('Reader2026!'),
      'Curious reader and software developer contributing notes on full-stack craft.',
      daysAgo(14)
    ).lastInsertRowid
  );

  const insertPost = db.prepare(`
    INSERT INTO posts (
      author_id, title, slug, excerpt, body, category,
      cover_image, cover_caption, reading_time_minutes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seededPosts = [
    {
      authorId: claireId,
      title: 'Civic Rooms and the Quiet Return of Daylight',
      excerpt:
        'Why the finest contemporary libraries trade spectacle for travertine, generous ceiling height, and honest north-facing light.',
      category: 'Essays' as PostCategory,
      coverImage: CURATED_COVERS.architecture,
      coverCaption: 'Afternoon shadows moving across travertine colonnades in a public reading room.',
      createdAt: daysAgo(1, 3),
      body: `Walk into a well-proportioned public library at three in the afternoon and the first thing you notice is rarely the books. It is the quality of silence produced by solid materials and unhurried daylight. Stone absorbs glare; pale oak warms the eye; high clerestory glass turns the weather outside into a slow, legible clock.

## Designing for Attention

Digital workspaces have spent the past decade chasing immediacy—brighter contrast, denser feeds, faster transitions. Civic architecture quietly moves in the opposite direction. Its best rooms give the mind a perimeter where focus feels effortless rather than enforced.

> A generous room does not demand your attention; it holds space so you can return it to the page in front of you.

When architects align reading tables perpendicular to tall window bays, readers share the same shifting horizon without sitting face-to-face under harsh overhead lamps. The result is a rare urban luxury: solitude experienced alongside strangers.

## Materials That Age With Dignity

Budget pressure often pushes institutions toward synthetic surfaces that look pristine on opening day and tired three winters later. By contrast, honed limestone, solid timber, and cast concrete accumulate patina. A faint scuff on an oak edge records decades of elbows, notebooks, and quiet study.

The same principle applies to the software we publish in. Clean margins, predictable navigation, and restrained typography outlast every decorative trend. When a reading platform gets out of the way, the essay stays the center of gravity.`,
    },
    {
      authorId: marcusId,
      title: 'Designing Predictable REST APIs With SQLite',
      excerpt:
        'How explicit input validation, foreign keys, and parameterized queries turn a lightweight embedded database into a rock-solid backend.',
      category: 'Engineering' as PostCategory,
      coverImage: CURATED_COVERS.workspace,
      coverCaption: 'Morning notes mapping out resource boundaries and database constraints.',
      createdAt: daysAgo(3, 5),
      body: `Every full-stack project reaches a moment where client-side convenience meets backend reality. Choosing a disciplined RESTful contract early prevents an entire class of subtle bugs once real users begin creating, editing, and deleting records simultaneously.

## Treat Constraints as Documentation

Relational schemas do more than store rows. Enabling foreign keys ensures that deleting a blog post automatically cleans up its orphaned comments, while unique constraints protect user registration from accidental duplicate accounts.

\`\`\`sql
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  author_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
\`\`\`

## Parameterize Everything, Return Predictable Shapes

Never assemble SQL statements by interpolating user text. Prepared statements separate query structure from untrusted input completely, eliminating injection vectors while keeping database execution fast and readable.

> Validate at the boundary, enforce ownership in the handler, and keep error messages specific enough to act on.

Finally, design HTTP status codes honestly: return 401 when a visitor is not signed in, 403 when they try to edit another writer's article, and 404 when a story no longer exists. Clear semantics make both frontend components and future API clients simpler to maintain.`,
    },
    {
      authorId: nadiaId,
      title: 'What Movable Type Still Teaches Digital Reading',
      excerpt:
        'From galley trays to CSS custom properties, physical typesetting offers enduring lessons about measure, rhythm, and restraint.',
      category: 'Design' as PostCategory,
      coverImage: CURATED_COVERS.typography,
      coverCaption: 'Metal letterpress blocks arranged inside an iron galley tray.',
      createdAt: daysAgo(6, 2),
      body: `Before screens could reflow a paragraph at sixty frames per second, every line of text had physical weight. Setting a headline meant lifting brass and lead blocks by hand, wedging thin strips of spacing metal between letters until the eye stopped snagging.

## Measure Matters More Than Font Choice

Readers often blame a typeface when an article feels exhausting to finish, yet the culprit is usually line length. On a widescreen monitor, unrestrained prose easily stretches past 120 characters per line, forcing the eye to hunt back to the left margin on every return sweep.

Constraining essay prose to roughly 65–75 characters creates an effortless cadence. Combined with relaxed line height and crisp paragraph spacing, even technical deep dives become calm to read.

## Hierarchy Through Scale and Whitespace

A common instinct on the web is to wrap every category, timestamp, and author label inside a bordered capsule. In print, those details stay unboxed—separated quietly by middots, light ink, and deliberate placement. Removing unnecessary boxes lets the headline, opening drop cap, and pull quote command the page naturally.`,
    },
    {
      authorId: claireId,
      title: 'Small Studios at the Edge of the Fjord',
      excerpt:
        'A field dispatch on why solitary writing cabins and slow internet connections are shaping a new generation of independent essays.',
      category: 'Culture' as PostCategory,
      coverImage: CURATED_COVERS.coastal,
      coverCaption: 'Timber-framed writing studio overlooking calm northern water under overcast skies.',
      createdAt: daysAgo(9, 4),
      body: `Along the western coast, a growing number of writers, editors, and independent programmers are trading open-plan offices for modest timber rooms built near water. The appeal is rarely romantic escapism; it is arithmetic. Fewer interruptions yield deeper drafts.

## The Rhythm of Slow Correspondence

Without instant chat channels pulling focus every four minutes, essays evolve through longer arcs. Notes written in the morning sit untouched through an afternoon walk, returning by dusk with their weakest arguments visibly exposed.

> Distance turns reaction into reflection, and reflection is where durable writing begins.

When those drafts finally reach a comment section, the conversation reflects the pace of the piece itself—thoughtful follow-up questions, shared references, and practical counterexamples rather than reflexive applause.`,
    },
    {
      authorId: marcusId,
      title: 'Session Security Without the Framework Bloat',
      excerpt:
        'A clear walkthrough of scrypt password hashing, opaque server-side tokens, and HttpOnly cookies built with Node standard libraries.',
      category: 'Engineering' as PostCategory,
      coverImage: '',
      coverCaption: '',
      createdAt: daysAgo(12, 1),
      body: `Authentication tutorials often jump straight to sprawling third-party stacks before explaining what a session actually guarantees. Understanding the three core primitives—password storage, token verification, and cookie attributes—takes less than a hundred lines of clear TypeScript.

## Salt and Hash Every Password

Passwords should never be reversible or stored in plain text. Generating a unique random salt per account and stretching the password through scrypt ensures identical passwords produce completely different digests.

\`\`\`ts
const salt = crypto.randomBytes(16).toString('hex');
const derived = crypto.scryptSync(password, salt, 64).toString('hex');
\`\`\`

## Store Token Hashes, Not Raw Secrets

When a user signs in, generate a random 32-byte session token, send the raw token in an HttpOnly cookie, and persist only its SHA-256 digest in your database. Even if someone inspects the session table directly, they cannot impersonate an active reader.

Pairing this with constant-time comparisons and explicit origin checks gives a small full-stack application remarkably resilient session handling with zero magic.`,
    },
  ];

  const postIds: number[] = [];
  for (const post of seededPosts) {
    const id = Number(
      insertPost.run(
        post.authorId,
        post.title,
        slugifyTitle(post.title),
        post.excerpt,
        post.body,
        post.category,
        post.coverImage,
        post.coverCaption,
        calculateReadingTime(post.body),
        post.createdAt,
        post.createdAt
      ).lastInsertRowid
    );
    postIds.push(id);
  }

  const insertComment = db.prepare(`
    INSERT INTO comments (post_id, author_id, body, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertComment.run(
    postIds[0],
    marcusId,
    'The comparison between honed stone and durable software typography really resonated. Good interfaces feel calmer on day five hundred than on day one.',
    daysAgo(0, 14),
    daysAgo(0, 14)
  );
  insertComment.run(
    postIds[0],
    readerId,
    'I visited a newly renovated municipal library last winter with north-facing clerestory glass—it completely changed how long I stayed to read.',
    daysAgo(0, 6),
    daysAgo(0, 6)
  );
  insertComment.run(
    postIds[1],
    readerId,
    'Enabling PRAGMA foreign_keys = ON in SQLite is such a good reminder. So many apps forget SQLite leaves foreign key enforcement off by default.',
    daysAgo(2, 4),
    daysAgo(2, 4)
  );
  insertComment.run(
    postIds[1],
    nadiaId,
    'Clear 401 vs 403 responses save so much guesswork when building the editing UI. Appreciate the concise breakdown.',
    daysAgo(1, 20),
    daysAgo(1, 20)
  );
  insertComment.run(
    postIds[2],
    claireId,
    'Unboxed metadata separated by middots is my favorite detail of classic print magazines. It instantly lowers visual fatigue.',
    daysAgo(4, 11),
    daysAgo(4, 11)
  );
}

export function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    bio: String(row.bio ?? ''),
    createdAt: String(row.created_at),
  };
}

export function mapPostSummaryRow(row: Record<string, unknown>): PostSummary {
  return {
    id: Number(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: String(row.excerpt),
    category: String(row.category) as PostCategory,
    coverImage: String(row.cover_image ?? ''),
    coverCaption: String(row.cover_caption ?? ''),
    authorId: Number(row.author_id),
    authorName: String(row.author_name),
    authorBio: String(row.author_bio ?? ''),
    readingTimeMinutes: Number(row.reading_time_minutes ?? 1),
    commentCount: Number(row.comment_count ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapCommentRow(row: Record<string, unknown>): CommentItem {
  return {
    id: Number(row.id),
    postId: Number(row.post_id),
    authorId: Number(row.author_id),
    authorName: String(row.author_name),
    body: String(row.body),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function getPostDetailById(db: DatabaseSync, id: number): PostDetail | null {
  const row = db
    .prepare(
      `
      SELECT
        p.id, p.title, p.slug, p.excerpt, p.body, p.category,
        p.cover_image, p.cover_caption, p.author_id,
        p.reading_time_minutes, p.created_at, p.updated_at,
        u.name AS author_name, u.bio AS author_bio,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
      FROM posts p
      JOIN users u ON u.id = p.author_id
      WHERE p.id = ?
    `
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!row) return null;

  const commentRows = db
    .prepare(
      `
      SELECT c.id, c.post_id, c.author_id, c.body, c.created_at, c.updated_at, u.name AS author_name
      FROM comments c
      JOIN users u ON u.id = c.author_id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC, c.id ASC
    `
    )
    .all(id) as Record<string, unknown>[];

  return {
    ...mapPostSummaryRow(row),
    body: String(row.body),
    comments: commentRows.map(mapCommentRow),
  };
}
