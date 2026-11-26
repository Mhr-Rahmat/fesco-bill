import { test } from 'node:test';
import assert from 'node:assert/strict';
import { officialUrl, parseFeed } from '../src/lib/feeds.ts';

const url = 'https://www.fesco.com.pk/feed.xml';
test('allows only explicitly approved HTTPS hosts and blocks URL tricks', () => {
  assert.equal(officialUrl(url), url);
  for (const value of ['http://www.fesco.com.pk/feed', 'https://fesco.com.pk.evil.test/feed', 'https://evil.fesco.com.pk/feed', 'https://127.0.0.1/feed', 'https://www.fesco.com.pk:444/feed', 'https://user:pass@www.fesco.com.pk/feed', 'javascript:alert(1)']) assert.throws(() => officialUrl(value));
});
test('reads RSS, strips markup, preserves original dates and rejects foreign article links', () => {
  const xml = `<rss version="2.0"><channel><item><title>Official update</title><link>https://www.fesco.com.pk/notice</link><description><![CDATA[<p>A short official announcement.</p>]]></description><pubDate>Tue, 01 Jan 2024 10:00:00 GMT</pubDate></item><item><title>Foreign</title><link>https://example.com/story</link></item></channel></rss>`;
  const items = parseFeed(xml,url); assert.equal(items.length,1); assert.equal(items[0].excerpt, 'A short official announcement.'); assert.equal(items[0].publishedAt, '2024-01-01T10:00:00.000Z'); assert.equal(items[0].needsReview,false);
});
test('reads Atom alternate links and does not invent missing dates', () => {
  const items = parseFeed('<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Notice</title><link rel="self" href="https://www.fesco.com.pk/id"/><link rel="alternate" href="/notice"/><summary>Official announcement summary.</summary></entry></feed>',url);
  assert.equal(items[0].url,'https://www.fesco.com.pk/notice'); assert.equal(items[0].publishedAt,null);
});
test('holds suspicious dates and empty descriptions for review', () => {
  const items = parseFeed('<rss><channel><item><title>Notice</title><link>/notice</link><pubDate>2999-01-01</pubDate></item></channel></rss>',url);
  assert.equal(items[0].publishedAt,null); assert.equal(items[0].needsReview,true);
});
test('rejects HTML, malformed XML, and entity declarations', () => {
  for (const value of ['<html><body>Not a feed</body></html>', '<rss><channel>', '<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss/>']) assert.throws(() => parseFeed(value,url));
});
test('limits source excerpts to 25 words', () => {
  const words = Array.from({length:60},(_,i) => `word${i}`).join(' ');
  const result = parseFeed(`<rss><channel><item><title>Notice</title><link>/notice</link><description>${words}</description></item></channel></rss>`,url);
  assert.equal(result[0].excerpt.split(' ').length,25);
});
