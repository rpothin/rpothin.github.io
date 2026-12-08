import { test } from "node:test";
import assert from "node:assert/strict";
import { closeCanvas, projectForRoute, updateLibrary } from "../../src/workspace";
import type { Series } from "../../src/types";

const series: Series[] = [
  { slug: "first", title: "First", description: "First series", tag: "series-first", posts: ["shared", "first-post"] },
  { slug: "second", title: "Second", description: "Second series", tag: "series-second", posts: ["shared"] },
];

test("shows an Overview for an explicit project or an article in the selected project", () => {
  assert.equal(projectForRoute("/series/second/", series)?.slug, "second");
  assert.equal(projectForRoute("/posts/first-post/", series, "first")?.slug, "first");
  assert.equal(projectForRoute("/posts/shared", series, "second")?.slug, "second");
  assert.equal(projectForRoute("/posts/first-post", series), undefined);
  assert.equal(projectForRoute("/posts/first-post", series, "second"), undefined);
  assert.equal(projectForRoute("/posts/shared", series), undefined);
  assert.equal(projectForRoute("/posts/standalone", series), undefined);
  assert.equal(projectForRoute("/", series), undefined);
});
test("Home and Library remain neutral rather than inheriting a series", () => {
  for (const route of ["/home", "/home/", "/", "/series", "/series/missing", "/posts/missing"]) {
    assert.equal(projectForRoute(route, series), undefined);
  }
});
test("Library tracks its latest query without disturbing other canvases", () => {
  const article = { path: "/posts/first-post", title: "Article" };
  const opened = updateLibrary([article], "?tag=security");
  const filtered = updateLibrary(opened, "?sort=oldest");
  assert.deepEqual(filtered, [article, { path: "/", title: "Library", search: "?sort=oldest" }]);
  assert.strictEqual(updateLibrary(filtered, "?sort=oldest"), filtered);
  assert.deepEqual(closeCanvas(filtered, "/posts/first-post").destination, "/?sort=oldest");
  const closed = closeCanvas(filtered, "/");
  assert.deepEqual(closed.remaining, [article]);
  assert.deepEqual(updateLibrary(closed.remaining, ""), [article, { path: "/", title: "Library", search: "" }]);
});
test("closing canvases selects an adjacent canvas, Overview, or Home", () => {
  const docs = [{ path: "/", title: "Library", search: "?q=hello" }, { path: "/about", title: "About" }];
  assert.equal(closeCanvas(docs, "/about").destination, "/?q=hello");
  assert.equal(closeCanvas(docs, "/", "first").destination, "/about");
  assert.equal(closeCanvas([docs[1]], "/about", "first").destination, "/series/first");
  assert.equal(closeCanvas([docs[0]], "/").destination, "/home");
});
