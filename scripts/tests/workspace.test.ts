import { test } from "node:test";
import assert from "node:assert/strict";
import { projectForRoute } from "../../src/workspace";
import type { Series } from "../../src/types";

const series: Series[] = [
  { slug: "first", title: "First", description: "First series", tag: "series-first", posts: ["shared", "first-post"] },
  { slug: "second", title: "Second", description: "Second series", tag: "series-second", posts: ["shared"] },
];

test("infers project context only from an explicit route or unambiguous membership", () => {
  assert.equal(projectForRoute("/series/second/", series)?.slug, "second");
  assert.equal(projectForRoute("/posts/first-post/", series)?.slug, "first");
  assert.equal(projectForRoute("/posts/shared", series), undefined);
  assert.equal(projectForRoute("/posts/standalone", series), undefined);
  assert.equal(projectForRoute("/", series), undefined);
});
test("Home and Library remain neutral rather than inheriting a series", () => {
  for (const route of ["/home", "/home/", "/", "/series", "/series/missing", "/posts/missing"]) {
    assert.equal(projectForRoute(route, series), undefined);
  }
});
