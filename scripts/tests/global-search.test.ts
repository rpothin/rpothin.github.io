import { test } from "node:test";
import assert from "node:assert/strict";
import lunr from "lunr";
import { globalSearchDocuments } from "../../src/globalSearch";
import type { PostMeta, Series } from "../../src/types";
import type { WorkCollection } from "../../src/workTypes";

test("global search distinguishes articles, series, collections and grouped entry destinations", () => {
  const posts: PostMeta[] = [{ slug: "first", title: "First article", description: "An article", date: "2026-01-01", tags: [] }];
  const series: Series[] = [{ slug: "journey", title: "Journey", description: "A series", tag: "series-journey", posts: ["first"] }];
  const work: WorkCollection[] = [
    { slug: "modules", title: "Modules", summary: "Infrastructure", description: "Tools", labels: [], links: [], relatedPosts: [], relatedSeries: [], entries: [
      { slug: "res-tenantsettings", title: "Tenant module", summary: "A module", kind: "module", links: [] },
    ] },
    { slug: "talks", title: "Talks", summary: "Events", description: "Sessions", labels: [], links: [], relatedPosts: [], relatedSeries: [], entries: [
      { slug: "two", title: "Réussir l'opérationnalisation et l’expérience", summary: "A session", kind: "talk", links: [], event: "Community governance event" },
    ] },
    { slug: "hub", title: "Community hub", summary: "A project", description: "Discovery", labels: ["Extension"], links: [], relatedPosts: [], relatedSeries: [], entries: [] },
  ];
  const documents = globalSearchDocuments(posts, series, work, new Map([["first", "distinctive body"]]));
  assert.deepEqual(documents.map(({ id, kind }) => [id, kind]), [
    ["/posts/first", "Article"], ["/series/journey", "Article series"], ["/work/modules", "Work collection"],
    ["/work/modules#res-tenantsettings", "Terraform module"], ["/work/talks", "Work collection"], ["/work/talks#two", "Presentation session"],
    ["/work/hub", "Portfolio project"],
  ]);
  const index = lunr(function () {
    this.ref("id"); this.field("title"); this.field("description"); this.field("content");
    for (const document of documents) this.add(document);
  });
  assert.equal(index.search("distinctive")[0].ref, "/posts/first");
  assert.equal(index.search("tenant")[0].ref, "/work/modules#res-tenantsettings");
  assert.equal(index.search("res-tenantsettings")[0].ref, "/work/modules#res-tenantsettings");
  assert.equal(index.search("governance")[0].ref, "/work/talks#two");
  assert.equal(index.search("opérationnalisation")[0].ref, "/work/talks#two");
  assert.equal(index.search("l'opérationnalisation")[0].ref, "/work/talks#two");
  assert.equal(index.search("expérience")[0].ref, "/work/talks#two");
  assert.equal(index.search("extension")[0].ref, "/work/hub");
});
