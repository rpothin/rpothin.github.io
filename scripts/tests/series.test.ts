import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSeries } from "../series";
import type { PostMeta } from "../../src/types";
import { seriesMetadata } from "../../src/seriesMetadata";

const posts: PostMeta[] = ["second", "first"].map((slug) => ({
  slug, title: slug, date: "2026-01-01", tags: ["series-example"], description: slug,
}));
const item = { slug: "example", title: "Example", description: "An ordered series", tag: "series-example", posts: ["first", "second"] };

test("preserves explicit order instead of catalog order", () => {
  assert.deepEqual(validateSeries([item], posts)[0].posts, ["first", "second"]);
});
test("rejects unknown, duplicate and omitted published posts", () => {
  for (const order of [["first", "private-draft"], ["first", "first"], ["first"], []]) {
    assert.throws(() => validateSeries([{ ...item, posts: order }], posts));
  }
});
test("rejects duplicate and unsafe slugs, and invalid fields", () => {
  assert.throws(() => validateSeries([item, item], posts));
  for (const patch of [{ slug: "../escape" }, { title: "" }, { description: "" }, { tag: "other" }]) {
    assert.throws(() => validateSeries([{ ...item, ...patch }], posts));
  }
  assert.throws(() => validateSeries([item], posts.map((post) => ({ ...post, tags: [] }))));
});

test("derives latest publication and common topics from series members", () => {
  const catalog = [
    { ...posts[0], date: "2025-03-20", tags: ["series-example", "shared", "second-only"] },
    { ...posts[1], date: "2024-12-01", tags: ["series-example", "shared"] },
    { ...posts[1], slug: "unrelated", date: "2026-01-01", tags: [] },
  ];
  assert.deepEqual(seriesMetadata(item, catalog), {
    count: 2, latestPublication: "2025-03-20", commonTopics: ["shared"],
  });
  assert.throws(() => seriesMetadata(item, catalog.filter((post) => post.slug !== "first")), /Missing post first/);
});

test("omits publication date and common topics when not available", () => {
  assert.deepEqual(seriesMetadata(item, posts.map((post) => ({ ...post, date: "", tags: [item.tag] }))), {
    count: 2, latestPublication: undefined, commonTopics: [],
  });
});
