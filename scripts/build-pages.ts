import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { getSiteUrl } from "./site-url";
import { readSeries } from "./series";
import type { PostMeta } from "../src/types";
import { seriesMetadata } from "../src/seriesMetadata";
import { displayPostTitle } from "../src/workspace";
import { readWork } from "./work";
import type { WorkCollection, WorkLink } from "../src/workTypes";

interface Post {
  slug: string;
  title: string;
  date: string;
  description: string;
}

const dist = path.resolve("dist");
const siteUrl = getSiteUrl();
const template = fs.readFileSync(path.join(dist, "index.html"), "utf-8");
const posts: (Post & PostMeta)[] = JSON.parse(fs.readFileSync(path.join(dist, "posts-meta.json"), "utf-8"));
const series = readSeries(posts);
const work = readWork(posts, series);
const siteTitle = "Raphael Pothin - Developer Blog";
const siteDescription = "Raphael Pothin's developer blog about Power Platform, GitHub, and open source";

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function resourceLinks(links: WorkLink[]): string {
  return links.length ? `<ul>${links.map((link) => `<li><a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a></li>`).join("")}</ul>` : "";
}

function workContent(item: WorkCollection): string {
  const entries = item.entries.map((entry) => {
    const metadata = [entry.event, entry.dateLabel, entry.language, entry.attribution].filter(Boolean).join(" · ");
    return `<li><article id="${escapeHtml(entry.slug)}"><h3><a href="#${escapeHtml(entry.slug)}">${escapeHtml(entry.title)}</a></h3>${metadata ? `<p>${escapeHtml(metadata)}</p>` : ""}<p>${escapeHtml(entry.summary)}</p>${entry.notes ? `<p>${escapeHtml(entry.notes)}</p>` : ""}${resourceLinks(entry.links)}</article></li>`;
  }).join("");
  const related = [
    ...item.relatedSeries.map((slug) => `<li><a href="/series/${slug}/">${escapeHtml(series.find((entry) => entry.slug === slug)!.title)} (article series)</a></li>`),
    ...item.relatedPosts.map((slug) => `<li><a href="/posts/${slug}/">${escapeHtml(posts.find((entry) => entry.slug === slug)!.title)}</a></li>`),
  ].join("");
  return `<nav aria-label="Work navigation"><a href="/work/">All work</a></nav><h1>${escapeHtml(item.title)}</h1><p>Labels: ${item.labels.map(escapeHtml).join(", ")}</p><p>${escapeHtml(item.description)}</p>${resourceLinks(item.links)}${entries ? `<h2>${item.entries[0].kind === "module" ? "Modules" : "Sessions"}</h2><ul>${entries}</ul>` : ""}${related ? `<h2>Related reading</h2><ul>${related}</ul>` : ""}`;
}

interface Page {
  route: string;
  canonicalRoute?: string;
  title: string;
  description: string;
  content: string;
  date?: string;
}

function replaceOnce(html: string, pattern: RegExp, replacement: string, label: string): string {
  const count = [...html.matchAll(pattern)].length;
  if (count !== 1) throw new Error(`Expected exactly one ${label} in page template; found ${count}`);
  return html.replace(pattern, () => replacement);
}

function renderPage(page: Page): string {
  const canonicalRoute = page.canonicalRoute ?? page.route;
  const url = `${siteUrl}${canonicalRoute}`;
  const title = canonicalRoute === "/" ? page.title : `${page.title} | ${siteTitle}`;
  const tags = [
    `<link data-page-seo rel="canonical" href="${escapeHtml(url)}">`,
    `<meta data-page-seo property="og:type" content="${page.date ? "article" : "website"}">`,
    `<meta data-page-seo property="og:title" content="${escapeHtml(title)}">`,
    `<meta data-page-seo property="og:description" content="${escapeHtml(page.description)}">`,
    `<meta data-page-seo property="og:url" content="${escapeHtml(url)}">`,
    `<meta data-page-seo name="twitter:card" content="summary">`,
    `<meta data-page-seo name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta data-page-seo name="twitter:description" content="${escapeHtml(page.description)}">`,
  ];
  if (page.date) {
    const imageUrl = new URL(`${siteUrl}/github-avatar.png`).href;
    tags.push(`<meta data-page-seo property="og:image" content="${escapeHtml(imageUrl)}">`);
    tags.push(`<meta data-page-seo name="twitter:image" content="${escapeHtml(imageUrl)}">`);
    tags.push(`<meta data-page-seo property="article:published_time" content="${escapeHtml(page.date)}">`);
    const json = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: page.title,
      description: page.description,
      datePublished: page.date,
      mainEntityOfPage: url,
      author: { "@type": "Person", name: "Raphael Pothin" },
    }).replace(/</g, "\\u003c");
    tags.push(`<script data-page-seo type="application/ld+json">${json}</script>`);
  }
  let rendered = replaceOnce(template, /<title\b[^>]*>[\s\S]*?<\/title\s*>/gi, `<title data-page-seo>${escapeHtml(title)}</title>`, "title");
  rendered = replaceOnce(rendered, /<meta\b(?=[^>]*\bname\s*=\s*["']description["'])[^>]*>/gi, `<meta data-page-seo name="description" content="${escapeHtml(page.description)}">`, "description meta");
  rendered = replaceOnce(rendered, /<\/head>/gi, `${tags.join("\n    ")}\n  </head>`, "closing head");
  return replaceOnce(rendered, /<div id="root"><\/div>/g, `<div id="root"><main id="main-content">${page.content}</main></div>`, "root placeholder");
}

function writePage(page: Page) {
  const html = renderPage(page);
  if (page.route === "/") {
    fs.writeFileSync(path.join(dist, "index.html"), html);
    return;
  }
  const relativePath = page.route.slice(1).replace(/\/$/, "");
  const directory = path.join(dist, relativePath);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "index.html"), html);
}

const pages: Page[] = [
  {
    route: "/",
    title: siteTitle,
    description: siteDescription,
    content: `<h1>What will you explore?</h1><p>${escapeHtml(siteDescription)}</p><ul><li><a href="/library/">Browse all posts</a></li><li><a href="/series/">Follow a series</a></li><li><a href="/work/">Explore work</a></li><li><a href="/about/">Meet the author</a></li></ul>`,
  },
  {
    route: "/library/",
    title: "Library",
    description: siteDescription,
    content: `<h1>Library</h1><p>All published posts</p><ul>${posts.map((post) =>
      `<li><a href="/posts/${encodeURIComponent(post.slug)}/">${escapeHtml(post.title)}</a></li>`).join("")}</ul>`,
  },
  ...["about", "privacy", "tips", "resume"].map((slug) => {
    const source = matter(fs.readFileSync(path.join("content", `${slug}.md`), "utf-8"));
    return {
      route: `/${slug}/`,
      title: String(source.data.title || slug),
      description: String(source.data.description || siteDescription),
      content: fs.readFileSync(path.join(dist, "content", `${slug}.html`), "utf-8"),
    };
  }),
  {
    route: "/search/",
    title: "Search",
    description: "Search articles, series, open-source projects, modules and talks.",
    content: `<h1>Search</h1><p>Search across articles, series and work. Search requires JavaScript.</p><ul><li><a href="/library/">Browse the Library</a></li><li><a href="/work/">Browse Work</a></li></ul>`,
  },
  {
    route: "/work/",
    title: "Work",
    description: "Open-source projects, infrastructure tools, and presentations.",
    content: `<h1>Work</h1><p>Open-source projects, infrastructure tools, and presentations.</p><ul>${work.map((item) => `<li><a href="/work/${item.slug}/">${escapeHtml(item.title)}</a><p>${escapeHtml(item.summary)}</p><p>Labels: ${item.labels.map(escapeHtml).join(", ")}</p></li>`).join("")}</ul>`,
  },
  ...work.map((item) => ({
    route: `/work/${item.slug}/`,
    title: item.title,
    description: item.summary,
    content: workContent(item),
  })),
  {
    route: "/series/",
    title: "Series",
    description: "Connected articles with a clear starting point and a curated reading order.",
    content: `<h1>Series</h1><ul>${series.map((item) => `<li><a href="/series/${item.slug}/">${escapeHtml(item.title)}</a><p>${escapeHtml(item.description)}</p></li>`).join("")}</ul>`,
  },
  ...series.map((item) => {
    const metadata = seriesMetadata(item, posts);
    return {
    route: `/series/${item.slug}/`,
    title: item.title,
    description: item.description,
    content: `<h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(item.description)}</p><dl><div><dt>Articles</dt><dd>${metadata.count}</dd></div>${metadata.latestPublication ? `<div><dt>Latest publication</dt><dd><time datetime="${escapeHtml(metadata.latestPublication)}">${escapeHtml(metadata.latestPublication)}</time></dd></div>` : ""}${metadata.commonTopics.length ? `<div><dt>Common topics</dt><dd>${metadata.commonTopics.map((topic) => `<a href="/library/?tag=${encodeURIComponent(topic)}">${escapeHtml(topic.replaceAll("-", " "))}</a>`).join(" ")}</dd></div>` : ""}</dl><h2>In this series</h2><ol>${item.posts.map((slug) => {
      const post = posts.find((post) => post.slug === slug)!;
      return `<li><a href="/posts/${slug}/">${escapeHtml(displayPostTitle(post.title, item))}</a><p>${escapeHtml(post.description)}</p></li>`;
    }).join("")}</ol>`,
    };
  }),
  ...posts.map((post) => {
    const project = series.find((item) => item.posts.includes(post.slug));
    const displayTitle = displayPostTitle(post.title, project);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) {
      throw new Error(`Invalid post slug: ${post.slug}`);
    }
    if (!post.title.trim() || !post.description.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(post.date)) {
      throw new Error(`Post needs a title, description, and publication date: ${post.slug}`);
    }
    return {
      route: `/posts/${encodeURIComponent(post.slug)}/`,
      title: post.title,
      description: post.description,
      date: post.date,
      content: `<article><h1>${escapeHtml(displayTitle)}</h1><time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>${fs.readFileSync(path.join(dist, "content", "posts", `${post.slug}.html`), "utf-8").replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, "")}</article>`,
    };
  }),
];

for (const page of pages) writePage(page);
writePage({ ...pages[0], route: "/home/", canonicalRoute: "/" });
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map((page) => `  <url><loc>${escapeHtml(`${siteUrl}${page.route}`)}</loc></url>`),
  "</urlset>",
  "",
].join("\n");
fs.writeFileSync(path.join(dist, "sitemap.xml"), sitemap);
console.log(`Generated ${pages.length} pages and sitemap.xml`);
