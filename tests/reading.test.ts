import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleSections, libraryFilters, readingTime, searchArticles } from '../src/lib/reading.ts';
import { starterGuides } from '../src/content/guides.ts';

test('shared library links validate filter values and pagination bounds', () => {
  assert.deepEqual(libraryFilters(new URLSearchParams('q=PDF&type=guide&sort=title&page=2')), { query:'PDF',kind:'guide',sort:'title',page:2 });
  assert.deepEqual(libraryFilters(new URLSearchParams('type=other&sort=other&page=-4')), { query:'',kind:'all',sort:'newest',page:1 });
  assert.equal(libraryFilters(new URLSearchParams('page=99999999999999999999')).page,1);
});

test('article contents preserve introductory text, repeated headings and plain text safely', () => {
  const sections = articleSections('Intro\n\n# Same title\nFirst paragraph.\n\n# Same title\n<script>plain text</script>');
  assert.deepEqual(sections.map(s => s.id), ['read-1','read-2','read-3']);
  assert.equal(sections[0].paragraphs[0],'Intro');
  assert.equal(sections[2].paragraphs[0],'<script>plain text</script>');
  assert.equal(readingTime('', 'en'),'1 min read');
});
test('library search matches body text and all query words in English and Urdu', () => {
  const results = searchArticles(starterGuides,'leading zeros','guide','newest','en');
  assert.ok(results.length > 0);
  assert.ok(results.some(a => a.slug === 'find-your-reference-number'));
  assert.equal(searchArticles(starterGuides,'not-a-word','all','newest','en').length,0);
  assert.ok(searchArticles(starterGuides,'ریفرنس','guide','title','ur').length > 0);
});
test('date sorting uses publication dates and leaves undated guides last', () => {
  const dated = [
    {...starterGuides[0],slug:'old',published_at:'2025-01-01T00:00:00Z'},
    {...starterGuides[1],slug:'new',published_at:'2026-01-01T00:00:00Z'},
    {...starterGuides[2],slug:'undated'},
  ];
  assert.deepEqual(searchArticles(dated,'','all','newest','en').map(a => a.slug),['new','old','undated']);
  assert.deepEqual(searchArticles(dated,'','all','oldest','en').map(a => a.slug),['old','new','undated']);
  assert.equal(searchArticles(dated,'','update','newest','en').length,0);
});
