import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import matter from "gray-matter";
import { getSiteUrl } from "./site-url";
import { readSeries } from "./series";
import type { PostMeta } from "../src/types";
import { seriesMetadata } from "../src/seriesMetadata";
import { displayPostTitle } from "../src/workspace";
import { readWork } from "./work";
import { globalSearchDocuments } from "../src/globalSearch";

interface Post {
  slug: string;
  title: string;
  date: string;
  description: string;
}

const dist = path.resolve("dist");
const siteUrl = getSiteUrl();
const posts: (Post & PostMeta)[] = JSON.parse(fs.readFileSync(path.join(dist, "posts-meta.json"), "utf-8"));
const series = readSeries(posts);
const work = readWork(posts, series);
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dist, "series.json"), "utf-8")), series);
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dist, "work.json"), "utf-8")), work);
const catalogScript = fs.readFileSync(path.join(dist, "catalog-data.js"), "utf-8");
assert(!catalogScript.includes("</script"), "Catalog data must not be able to close its script element");
const catalogContext = { window: {} as { __BLOG_CATALOG__?: { posts: Post[]; series: typeof series; work: typeof work } } };
vm.runInNewContext(catalogScript, catalogContext);
assert.deepEqual(JSON.parse(JSON.stringify(catalogContext.window.__BLOG_CATALOG__)), { posts, series, work }, "First-paint catalog must match generated static content");
const searchDocuments = JSON.parse(fs.readFileSync(path.join(dist, "global-search-documents.json"), "utf-8"));
const expectedSearchDocuments = globalSearchDocuments(posts, series, work, new Map()).map(({ id, title, description, kind }) => ({ id, title, description, kind }));
assert.deepEqual(searchDocuments, expectedSearchDocuments, "Global search destinations must match the catalog");
const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf-8");
const imageUrl = new URL(`${siteUrl}/github-avatar.png`);
assert(["http:", "https:"].includes(imageUrl.protocol), "Social image URL must be absolute HTTP(S)");
assert(fs.existsSync(path.join(dist, "github-avatar.png")), "Missing social image");
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const siteTitle = "Raphael Pothin - Developer Blog";
const siteDescription = "Raphael Pothin's developer blog about Power Platform, GitHub, and open source";
const pageMetadata = new Map<string, { title: string; description: string }>([
  ["/", { title: siteTitle, description: siteDescription }],
  ["/library/", { title: `Library | ${siteTitle}`, description: siteDescription }],
  ...["about", "privacy", "tips", "resume"].map((slug): [string, { title: string; description: string }] => {
    const source = matter(fs.readFileSync(path.join("content", `${slug}.md`), "utf-8"));
    return [`/${slug}/`, {
      title: `${String(source.data.title || slug)} | ${siteTitle}`,
      description: String(source.data.description || siteDescription),
    }];
  }),
  ["/search/", { title: `Search | ${siteTitle}`, description: "Search articles, series, open-source projects, modules and talks." }],
  ["/work/", { title: `Work | ${siteTitle}`, description: "Open-source projects, infrastructure tools, and presentations." }],
  ...work.map((item): [string, { title: string; description: string }] => [
    `/work/${item.slug}/`, { title: `${item.title} | ${siteTitle}`, description: item.summary },
  ]),
  ...posts.map((post): [string, { title: string; description: string }] => [
    `/posts/${encodeURIComponent(post.slug)}/`,
    { title: `${post.title} | ${siteTitle}`, description: post.description },
  ]),
  ["/series/", { title: `Series | ${siteTitle}`, description: "Connected articles with a clear starting point and a curated reading order." }],
  ...series.map((item): [string, { title: string; description: string }] => [
    `/series/${item.slug}/`, { title: `${item.title} | ${siteTitle}`, description: item.description },
  ]),
]);
const urls = ["/", "/library/", "/about/", "/privacy/", "/tips/", "/resume/", "/search/", "/work/", ...work.map((item) => `/work/${item.slug}/`), "/series/", ...series.map((item) => `/series/${item.slug}/`), ...posts.map((post) => `/posts/${encodeURIComponent(post.slug)}/`)];
const homeHtml = fs.readFileSync(path.join(dist, "index.html"), "utf-8");
const libraryHtml = fs.readFileSync(path.join(dist, "library", "index.html"), "utf-8");
const homeAliasHtml = fs.readFileSync(path.join(dist, "home", "index.html"), "utf-8");
assert(homeHtml.includes("<h1>What will you explore?</h1>") && homeHtml.includes('href="/library/"'), "Root must contain Home and link to Library");
assert(homeHtml.includes('href="/work/"'), "Root must link to Work");
assert(libraryHtml.includes("<h1>Library</h1>") && posts.every((post) => libraryHtml.includes(`href="/posts/${encodeURIComponent(post.slug)}/"`)), "Library must contain all published posts");
assert(homeAliasHtml.includes(`<link data-page-seo rel="canonical" href="${escapeHtml(`${siteUrl}/`)}">`), "Home alias must canonicalize to root");
assert(homeAliasHtml.includes("<h1>What will you explore?</h1>"), "Home alias must retain crawlable Home content");
assert(homeAliasHtml.includes(`<meta data-page-seo property="og:url" content="${escapeHtml(`${siteUrl}/`)}">`), "Home alias social URL must point to root");
const aboutHtml = fs.readFileSync(path.join(dist, "about", "index.html"), "utf-8");
assert(aboutHtml.includes('<a class="resume-button" href="/resume">View my resume</a>'), "Missing static Resume link");
assert(aboutHtml.indexOf("linkedin.com/in/raphael-pothin") < aboutHtml.indexOf('<p align="center"><a class="resume-button"'), "Resume must follow the social links on a centered row");
const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
assert.deepEqual(locations, urls.map((url) => escapeHtml(`${siteUrl}${url}`)));
assert.equal(new Set(locations).size, locations.length, "Duplicate sitemap URL");
assert(!/ &|&(?!(?:amp|lt|gt|quot|#39);)/.test(sitemap), "Unescaped XML entity");

for (const item of work) {
  const html = fs.readFileSync(path.join(dist, "work", item.slug, "index.html"), "utf-8");
  assert(html.includes(`<h1>${escapeHtml(item.title)}</h1>`), `Missing collection title: ${item.slug}`);
  assert(html.includes(escapeHtml(item.description)), `Missing collection description: ${item.slug}`);
  for (const entry of item.entries) {
    assert(html.includes(`id="${entry.slug}"`), `Missing deep-link target: ${item.slug}#${entry.slug}`);
    assert(html.includes(escapeHtml(entry.title)), `Missing entry title: ${entry.slug}`);
    for (const link of entry.links) assert(html.includes(`href="${escapeHtml(link.url)}"`), `Missing entry resource: ${entry.slug}`);
  }
}

for (const route of urls) {
  const relativePath = route.slice(1).replace(/\/$/, "");
  const file = route === "/" ? "index.html" : path.join(relativePath, "index.html");
  const html = fs.readFileSync(path.join(dist, file), "utf-8");
  const metadata = pageMetadata.get(route);
  assert(metadata, `Missing expected metadata: ${route}`);
  assert.equal((html.match(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi) || []).length, 1, `Expected one title: ${route}`);
  assert(html.includes(`<title data-page-seo>${escapeHtml(metadata.title)}</title>`), `Incorrect title: ${route}`);
  assert.equal((html.match(/<meta\b(?=[^>]*\bname\s*=\s*["']description["'])[^>]*>/gi) || []).length, 1, `Expected one description: ${route}`);
  assert(html.includes(`<meta data-page-seo name="description" content="${escapeHtml(metadata.description)}">`), `Incorrect description: ${route}`);
  assert(html.includes(`<link data-page-seo rel="canonical" href="${escapeHtml(`${siteUrl}${route}`)}">`), `Missing canonical: ${route}`);
  assert(html.includes(`<meta data-page-seo property="og:title" content="${escapeHtml(metadata.title)}">`), `Incorrect social title: ${route}`);
  assert(html.includes(`<meta data-page-seo property="og:url" content="${escapeHtml(`${siteUrl}${route}`)}">`), `Incorrect social URL: ${route}`);
  assert(html.includes('<script src="/catalog-data.js"></script>'), `Missing synchronous catalog: ${route}`);
  assert(html.includes("<main id=\"main-content\">"), `Missing static content: ${route}`);
  if (route !== "/") assert(!fs.existsSync(path.join(dist, `${relativePath}.html`)), `Unexpected route sibling: ${route}`);
}

for (const post of posts) {
  const html = fs.readFileSync(path.join(dist, "posts", post.slug, "index.html"), "utf-8");
  const fragment = fs.readFileSync(path.join(dist, "content", "posts", `${post.slug}.html`), "utf-8")
    .replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, "");
  const displayTitle = displayPostTitle(post.title, series.find((item) => item.posts.includes(post.slug)));
  assert(html.includes(`<h1>${escapeHtml(displayTitle)}</h1>`), `Missing title: ${post.slug}`);
  assert(html.includes(`name="description" content="${escapeHtml(post.description)}"`), `Missing description: ${post.slug}`);
  assert(html.includes(`<time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>`), `Missing date: ${post.slug}`);
  assert(html.includes(fragment), `Missing article body: ${post.slug}`);
  for (const match of fragment.matchAll(/onclick='([^']*)'/g)) {
    assert.doesNotThrow(() => new Function(match[1]), `Invalid static code-copy handler: ${post.slug}`);
  }
  const title = `${post.title} | Raphael Pothin - Developer Blog`;
  const url = `${siteUrl}/posts/${encodeURIComponent(post.slug)}/`;
  for (const [attribute, name, value] of [
    ["property", "og:type", "article"],
    ["property", "og:title", title],
    ["property", "og:description", post.description],
    ["property", "og:url", url],
    ["name", "twitter:card", "summary"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", post.description],
  ]) {
    assert(html.includes(`${attribute}="${name}" content="${escapeHtml(value)}"`), `Incorrect ${name}: ${post.slug}`);
  }

  for (const item of series) {
    const html = fs.readFileSync(path.join(dist, "series", item.slug, "index.html"), "utf-8");
    const metadata = seriesMetadata(item, posts);
    const links = [...html.matchAll(/<a href="\/posts\/([^"]+)\/">/g)].map((match) => match[1]);
    assert.deepEqual(links, item.posts, `Incorrect series reading order: ${item.slug}`);
    assert(html.includes(`<dt>Articles</dt><dd>${metadata.count}</dd>`), `Incorrect article count: ${item.slug}`);
    if (metadata.latestPublication) assert(html.includes(`<dt>Latest publication</dt><dd><time datetime="${metadata.latestPublication}">${metadata.latestPublication}</time></dd>`), `Incorrect latest publication: ${item.slug}`);
    for (const topic of metadata.commonTopics) assert(html.includes(`href="/library/?tag=${encodeURIComponent(topic)}">${escapeHtml(topic.replaceAll("-", " "))}</a>`), `Missing common topic: ${item.slug}`);
    assert(html.includes(`property="og:url" content="${escapeHtml(`${siteUrl}/series/${item.slug}/`)}"`));
    assert(html.includes(`name="twitter:description" content="${escapeHtml(item.description)}"`));
  }
  assert(html.includes(`property="og:image" content="${escapeHtml(imageUrl.href)}"`), `Missing Open Graph image: ${post.slug}`);
  assert(html.includes(`name="twitter:image" content="${escapeHtml(imageUrl.href)}"`), `Missing X image: ${post.slug}`);
  const json = html.match(/<script data-page-seo type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert(json, `Missing structured data: ${post.slug}`);
  const structured = JSON.parse(json[1]);
  assert.equal(structured["@type"], "BlogPosting");
  assert.equal(structured.headline, post.title);
  assert.equal(structured.description, post.description);
  assert.equal(structured.datePublished, post.date);
  assert.equal(structured.mainEntityOfPage, `${siteUrl}/posts/${encodeURIComponent(post.slug)}/`);
}

for (const filename of fs.readdirSync(path.join("content", "posts")).filter((name) => name.endsWith(".md"))) {
  const included = posts.some((post) => post.slug === filename.slice(0, -3));
  assert(included, `Missing published post: ${filename}`);
}

console.log(`Validated ${posts.length} article pages and ${urls.length} sitemap URLs`);
