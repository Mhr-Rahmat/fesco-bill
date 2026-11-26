import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateArticle } from '../src/lib/article-validation.ts';
import { starterGuides } from '../src/content/guides.ts';

test('all six starter guides have complete content in both languages', () => {
  assert.equal(starterGuides.length,6);
  for (const article of starterGuides) { assert.doesNotThrow(() => validateArticle(article)); assert.ok(article.body.ur.length > 200); assert.ok(article.body.en.length > 200); assert.equal(article.published_at,null); }
});
test('published guides require both languages and a safe slug', () => {
  const article = structuredClone(starterGuides[0]); article.body.ur = ''; assert.throws(() => validateArticle(article));
  article.status = 'draft'; assert.doesNotThrow(() => validateArticle(article));
  article.slug = '../admin'; assert.throws(() => validateArticle(article));
});
test('updates require a verified-domain source and reject invented future dates', () => {
  const article = { ...structuredClone(starterGuides[0]), kind: 'update' };
  assert.throws(() => validateArticle(article));
  const withSource = { ...article, source_url: 'https://www.fesco.com.pk/notice' }; assert.doesNotThrow(() => validateArticle(withSource));
  assert.throws(() => validateArticle({ ...withSource, source_url: 'https://example.com/notice' }));
  assert.throws(() => validateArticle({ ...withSource, published_at: '2999-01-01T00:00:00Z' }));
});
