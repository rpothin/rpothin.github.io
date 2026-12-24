import { test } from "node:test";
import assert from "node:assert/strict";
import { validateWork } from "../work";
import type { PostMeta, Series } from "../../src/types";
import { filterWorkItems, workDetailUrl, workFilter, workItems, workListUrl } from "../../src/workItems";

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

test("Work filters distinguish collections, projects, modules and sessions", () => {
  const project = { ...collection, slug: "project", title: "Standalone project", entries: [] };
  const talks = { ...collection, slug: "talks", title: "Presentations", entries: [{ ...entry, slug: "session", kind: "talk", title: "Example session", event: "Community Day", language: "French" }] };
  const items = workItems(validateWork([collection, project, talks], posts, series));
  assert.deepEqual(filterWorkItems(items, "projects", "").map((item) => item.title), ["Standalone project"]);
  assert.deepEqual(filterWorkItems(items, "collections", "").map((item) => item.title), ["Example", "Presentations"]);
  assert.deepEqual(filterWorkItems(items, "modules", "").map((item) => item.title), ["Example module"]);
  assert.deepEqual(filterWorkItems(items, "talks", "community day").map((item) => item.title), ["Example session"]);
  assert.equal(filterWorkItems(items, "all", "not present").length, 0);
  assert.equal(filterWorkItems(items, workFilter("invalid"), "").length, 0);
  assert.equal(workFilter(null), "all");
});

test("Work detail links retain list filters and existing entry fragments", () => {
  const items = workItems(validateWork([collection], posts, series));
  const module = items.find((item) => item.entry);
  assert.ok(module);
  assert.equal(workDetailUrl(module), "/work/example#example-module");
  assert.equal(workDetailUrl(module, "?type=modules&q=example"), "/work/example?type=modules&q=example#example-module");
  assert.equal(workDetailUrl(items[0], "?q=example"), "/work/example?q=example");
  assert.equal(workListUrl("?type=modules&q=example"), "/work?type=modules&q=example");
});
