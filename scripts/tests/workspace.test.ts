import { test } from "node:test";
import assert from "node:assert/strict";
import { postGroups, projectForRoute } from "../../src/workspace";
import type { PostMeta, Series } from "../../src/types";

const series: Series[] = [
  { slug: "first", title: "First", description: "First series", tag: "series-first", posts: ["shared", "first-post"] },
  { slug: "second", title: "Second", description: "Second series", tag: "series-second", posts: ["shared"] },
];
const posts: PostMeta[] = ["standalone", "first-post", "shared"].map((slug) => ({
  slug, title: slug, description: slug, date: "2026-01-01", tags: [],
}));

test("infers project context only from an explicit route or unambiguous membership", () => {
  assert.equal(projectForRoute("/series/second/", series)?.slug, "second");
  assert.equal(projectForRoute("/posts/first-post/", series)?.slug, "first");
  assert.equal(projectForRoute("/posts/shared", series), undefined);
  assert.equal(projectForRoute("/posts/standalone", series), undefined);
  assert.equal(projectForRoute("/", series), undefined);
});
test("groups real members without losing standalone posts or changing input order", () => {
  assert.deepEqual(postGroups(posts, series).map((group) => [group.id, group.posts.map((post) => post.slug)]), [
    ["series/first", ["first-post", "shared"]], ["series/second", ["shared"]], ["standalone", ["standalone"]],
  ]);
});
test("filtered collections omit empty groups and keep canonical post identities", () => {
  const filtered = posts.filter((post) => post.slug === "shared");
  const groups = postGroups(filtered, series);
  assert.equal(groups.length, 2);
  assert(groups.every((group) => group.posts[0] === filtered[0]));
  assert.deepEqual(postGroups([], series), []);
});
