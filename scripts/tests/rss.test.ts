import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRss, readRssPreference, type RssPost } from "../rss";

const site = "https://example.test";
const date = "Tue, 03 Feb 2026 00:00:00 GMT";
const post = (slug: string): RssPost => ({
  slug, title: slug, date: "2026-02-03", tags: [], description: "Synopsis",
});

test("includes the complete ordered catalog regardless of provenance and honors explicit opt-out", () => {
  const posts = Array.from({ length: 32 }, (_, i) => ({
    ...post(`post-${i}`), originalUrl: "https://medium.example/original",
  }));
  const feed = buildRss([...posts, { ...post("excluded"), includeInRss: false }], new Map(), site, date);
  assert.equal(feed.itemCount, 32);
  const guids = [...feed.xml.matchAll(/<guid isPermaLink="true">([^<]+)<\/guid>/g)].map((match) => match[1]);
  assert.deepEqual(guids, posts.map((item) => `${site}/posts/${item.slug}`));
  assert.equal(new Set(guids).size, 32);
  assert.doesNotMatch(feed.xml, /medium\.example|posts\/excluded/);
  assert.equal((feed.xml.match(/<pubDate>Tue, 03 Feb 2026 00:00:00 GMT<\/pubDate>/g) || []).length, 32);
});

test("escapes XML text and preserves local links, GUIDs and synopsis fallback", () => {
  const first = { ...post("welcome"), title: `A & B < "C" > 'D'`, description: `It's <useful> & "clear"`, tags: ["A & B"] };
  const second = { ...post("other"), description: "" };
  const feed = buildRss([first, second], new Map([["other", "Fallback & summary"]]), site, date).xml;
  assert.match(feed, /<title>A &amp; B &lt; &quot;C&quot; &gt; &apos;D&apos;<\/title>/);
  assert.match(feed, /<description>It&apos;s &lt;useful&gt; &amp; &quot;clear&quot;<\/description>/);
  assert.match(feed, /<category>A &amp; B<\/category>/);
  assert.match(feed, /<description>Fallback &amp; summary<\/description>/);
  assert.match(feed, /<link>https:\/\/example\.test\/posts\/welcome\/<\/link>/);
  assert.match(feed, /<guid isPermaLink="true">https:\/\/example\.test\/posts\/welcome<\/guid>/);
});

test("requires explicit RSS preferences to be booleans", () => {
  assert.equal(readRssPreference(undefined, "post"), undefined);
  assert.equal(readRssPreference(true, "post"), true);
  assert.equal(readRssPreference(false, "post"), false);
  for (const value of ["false", null, 0]) {
    assert.throws(() => readRssPreference(value, "post"), /includeInRss must be a boolean/);
  }
});
