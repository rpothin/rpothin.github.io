import { test } from "node:test";
import assert from "node:assert/strict";
import { canvasKindForRoute, closeCanvas, displayPostTitle, projectForRoute, shouldRegisterCanvas, updateLibrary } from "../../src/workspace";
import type { Series } from "../../src/types";

const series: Series[] = [
  { slug: "first", title: "First", description: "First series", tag: "series-first", posts: ["shared", "first-post"] },
  { slug: "second", title: "Second", description: "Second series", tag: "series-second", posts: ["shared"] },
];

test("derives project context from a project or a member article URL", () => {
  assert.equal(projectForRoute("/series/second/", series)?.slug, "second");
  assert.equal(projectForRoute("/posts/first-post/", series)?.slug, "first");
  assert.equal(projectForRoute("/posts/shared", series)?.slug, "first");
  assert.equal(projectForRoute("/posts/standalone", series), undefined);
  assert.equal(projectForRoute("/", series), undefined);
});
test("Home and Library remain neutral rather than inheriting a series", () => {
  for (const route of ["/home", "/home/", "/", "/library", "/library/", "/series", "/series/missing", "/posts/missing"]) {
    assert.equal(projectForRoute(route, series), undefined);
  }
});
test("only Library, articles, and explicit not-found documents use closable canvases", () => {
  assert.equal(canvasKindForRoute("/library"), "library");
  assert.equal(canvasKindForRoute("/library/"), "library");
  assert.equal(canvasKindForRoute("/posts/a-post"), "article");
  for (const route of ["/", "/about", "/resume", "/privacy", "/tips", "/series", "/home", "/search", "/work", "/work/modules"]) {
    assert.equal(canvasKindForRoute(route), undefined);
  }
  assert.equal(shouldRegisterCanvas("library"), true);
  assert.equal(shouldRegisterCanvas("article"), true);
  assert.equal(shouldRegisterCanvas("error"), true);
  assert.equal(shouldRegisterCanvas(undefined), false);
});
test("display titles normalize the series prefix without altering standalone content", () => {
  const project = series[0];
  assert.equal(displayPostTitle("FIRST — A title", project), "First — A title");
  assert.equal(displayPostTitle("A standalone title"), "A standalone title");
});
test("Library tracks its latest query without disturbing other canvases", () => {
  const article = { path: "/posts/first-post", title: "Article" };
  const opened = updateLibrary([article], "?tag=security");
  const filtered = updateLibrary(opened, "?sort=oldest");
  assert.deepEqual(filtered, [article, { path: "/library", title: "Library", search: "?sort=oldest" }]);
  assert.strictEqual(updateLibrary(filtered, "?sort=oldest"), filtered);
  assert.deepEqual(closeCanvas(filtered, "/posts/first-post").destination, "/library?sort=oldest");
  const closed = closeCanvas(filtered, "/library");
  assert.deepEqual(closed.remaining, [article]);
  assert.deepEqual(updateLibrary(closed.remaining, ""), [article, { path: "/library", title: "Library", search: "" }]);
});
test("closing canvases selects an adjacent canvas, Overview, or Home", () => {
  const docs = [{ path: "/library", title: "Library", search: "?q=hello" }, { path: "/about", title: "About" }];
  assert.equal(closeCanvas(docs, "/about").destination, "/library?q=hello");
  assert.equal(closeCanvas(docs, "/library", "first").destination, "/about");
  assert.equal(closeCanvas([docs[1]], "/about", "first").destination, "/series/first");
  assert.equal(closeCanvas([docs[0]], "/library").destination, "/");
});
