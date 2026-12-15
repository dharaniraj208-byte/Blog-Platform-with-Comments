import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReadingTime,
  countWords,
  formatRelativeTime,
  getInitials,
  parseArticleBlocks,
  sanitizeImageUrl,
  slugifyTitle,
  validateCommentInput,
  validateLoginInput,
  validatePostInput,
  validateRegisterInput,
} from './blogLogic';

test('slugifyTitle normalizes punctuation and casing', () => {
  assert.equal(slugifyTitle('The Architecture of Calm Software!'), 'the-architecture-of-calm-software');
  assert.equal(slugifyTitle('   '), 'untitled-story');
});

test('countWords and calculateReadingTime estimate read time accurately', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('One two three four'), 4);
  assert.equal(calculateReadingTime('short note'), 1);
  const fourFiftyWords = new Array(450).fill('word').join(' ');
  assert.equal(calculateReadingTime(fourFiftyWords), 3);
});

test('sanitizeImageUrl allows curated local images and https URLs only', () => {
  assert.equal(
    sanitizeImageUrl('/src/assets/images/cover_architecture_light_1797315270191.jpg'),
    '/src/assets/images/cover_architecture_light_1797315270191.jpg'
  );
  assert.equal(sanitizeImageUrl('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeImageUrl('/src/assets/images/../secret.env'), '');
});

test('validateRegisterInput enforces required fields and email format', () => {
  const invalid = validateRegisterInput({ name: 'A', email: 'not-an-email', password: '123' });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.password);

  const valid = validateRegisterInput({
    name: '  Elena Brooks  ',
    email: 'ELENA@EXAMPLE.COM',
    password: 'StrongPassword9!',
    bio: 'Essayist',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.email, 'elena@example.com');
  assert.equal(valid.data?.name, 'Elena Brooks');
});

test('validateLoginInput checks email and non-empty password', () => {
  assert.equal(validateLoginInput({ email: '', password: '' }).ok, false);
  assert.equal(validateLoginInput({ email: 'reader@foliopress.dev', password: 'secret' }).ok, true);
});

test('validatePostInput rejects missing content and unsafe cover URLs', () => {
  const bad = validatePostInput({
    title: 'Hi',
    excerpt: 'Too short',
    body: 'Not long enough',
    category: 'Unknown',
    coverImage: 'javascript:void(0)',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.excerpt);
  assert.ok(bad.errors.body);
  assert.ok(bad.errors.category);
  assert.ok(bad.errors.coverImage);

  const good = validatePostInput({
    title: 'Building Reliable REST APIs',
    excerpt: 'Practical notes on schema validation and predictable error responses.',
    body: 'Reliable backend APIs begin with explicit input contracts and parameterized database queries.',
    category: 'Engineering',
  });
  assert.equal(good.ok, true);
});

test('validateCommentInput trims whitespace and enforces bounds', () => {
  assert.equal(validateCommentInput({ body: '   ' }).ok, false);
  assert.equal(validateCommentInput({ body: 'a' }).ok, false);
  const valid = validateCommentInput({ body: '  Thoughtful breakdown, thank you.  ' });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.body, 'Thoughtful breakdown, thank you.');
});

test('parseArticleBlocks splits headings, quotes, code fences, and paragraphs safely', () => {
  const source = [
    'Opening paragraph text.',
    '## Section Title',
    '> A quiet quote worth keeping.',
    '```sql\nSELECT * FROM posts WHERE id = ?;\n```',
    'Closing note.',
  ].join('\n\n');

  const blocks = parseArticleBlocks(source);
  assert.deepEqual(blocks, [
    { type: 'paragraph', text: 'Opening paragraph text.' },
    { type: 'heading', text: 'Section Title' },
    { type: 'quote', text: 'A quiet quote worth keeping.' },
    { type: 'code', text: 'SELECT * FROM posts WHERE id = ?;' },
    { type: 'paragraph', text: 'Closing note.' },
  ]);
});

test('getInitials and formatRelativeTime produce readable labels', () => {
  assert.equal(getInitials('Elena Brooks'), 'EB');
  assert.equal(getInitials('Ada'), 'AD');
  const now = new Date('2026-12-14T12:00:00Z').getTime();
  assert.equal(formatRelativeTime('2026-12-14T11:59:45Z', now), 'Just now');
  assert.equal(formatRelativeTime('2026-12-14T11:45:00Z', now), '15m ago');
  assert.equal(formatRelativeTime('2026-12-14T09:00:00Z', now), '3h ago');
});
