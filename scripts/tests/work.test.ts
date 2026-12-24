import { test } from "node:test";
import assert from "node:assert/strict";
import { validateWork } from "../work";
import type { PostMeta, Series } from "../../src/types";

const posts: PostMeta[] = [{ slug: "related-post", title: "Post", date: "2026-01-01", tags: [], description: "Post" }];
const series: Series[] = [{ slug: "related-series", title: "Series", description: "Series", tag: "series-related", posts: [] }];
const entry = { slug: "example-module", title: "Example module", summary: "A useful module.", kind: "module", links: [{ label: "Source", url: "https://github.com/example/project" }] };
const collection = {
  slug: "example",
  title: "Example",
  summary: "A collection.",
  description: "More about this collection.",
  links: [{ label: "Project", url: "https://example.com/project" }],
  entries: [entry],
  relatedPosts: ["related-post"],
  relatedSeries: ["related-series"],
};

test("validates and preserves curated work data", () => {
  assert.deepEqual(validateWork([collection], posts, series), [collection]);
});

test("rejects unsafe and duplicate collection or entry slugs", () => {
  for (const slug of ["../escape", "Upper-case", "bad slug", ""]) {
    assert.throws(() => validateWork([{ ...collection, slug }], posts, series), /slug/);
  }
  assert.throws(() => validateWork([collection, collection], posts, series), /Duplicate work collection slug/);
  assert.throws(() => validateWork([{ ...collection, entries: [entry, entry] }], posts, series), /Duplicate work entry slug/);
  assert.throws(() => validateWork([{ ...collection, entries: [{ ...entry, slug: "../escape" }] }], posts, series), /safe lowercase slug/);
});

test("rejects invalid URLs, labels, and kinds", () => {
  for (const url of ["relative/path", "javascript:alert(1)", "ftp://example.com/file", "https://"]) {
    assert.throws(() => validateWork([{ ...collection, links: [{ label: "Project", url }] }], posts, series), /HTTP\(S\) URL/);
  }
  assert.throws(() => validateWork([{ ...collection, links: [{ label: " ", url: "https://example.com" }] }], posts, series), /label/);
  assert.throws(() => validateWork([{ ...collection, entries: [{ ...entry, kind: "article" }] }], posts, series), /kind/);
  assert.throws(() => validateWork([{ ...collection, entries: [entry, { ...entry, slug: "talk", kind: "talk" }] }], posts, series), /must not mix/);
  assert.throws(() => validateWork([{ ...collection, links: [collection.links[0], collection.links[0]] }], posts, series), /duplicate URL/);
});

test("rejects missing required strings and invalid references", () => {
  assert.throws(() => validateWork([{ ...collection, description: " " }], posts, series), /description/);
  assert.throws(() => validateWork([{ ...collection, entries: [{ ...entry, summary: "" }] }], posts, series), /summary/);
  assert.throws(() => validateWork([{ ...collection, relatedPosts: ["missing-post"] }], posts, series), /unknown item/);
  assert.throws(() => validateWork([{ ...collection, relatedSeries: ["missing-series"] }], posts, series), /unknown item/);
  assert.throws(() => validateWork([{ ...collection, relatedPosts: ["related-post", "related-post"] }], posts, series), /duplicate reference/);
});
