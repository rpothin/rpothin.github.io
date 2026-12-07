import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSeries } from "../series";
import type { PostMeta } from "../../src/types";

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
