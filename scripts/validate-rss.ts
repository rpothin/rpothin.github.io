import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { getSiteUrl } from "./site-url";

const RSS_PATH = path.resolve("public", "rss.xml");
const POSTS_DIR = path.resolve("content", "posts");

function fail(message: string): never {
  console.error(`❌ RSS validation failed: ${message}`);
  process.exit(1);
}

function postFiles(dir: string, prefix = ""): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) return postFiles(path.join(dir, entry.name), relative);
    return entry.name.endsWith(".md") ? [relative] : [];
  });
}

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function main() {
  const siteUrl = getSiteUrl();
  if (!fs.existsSync(RSS_PATH)) fail("Missing public/rss.xml");
  const xml = fs.readFileSync(RSS_PATH, "utf-8").trim();
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>') ||
      !xml.includes('<rss version="2.0">') || !xml.includes("<channel>") ||
      !xml.endsWith("</rss>")) fail("Missing RSS document structure");

  const expected = postFiles(POSTS_DIR).map((file) => {
    const { data } = matter(fs.readFileSync(path.join(POSTS_DIR, file), "utf-8"));
    const slug = file.replace(/\.md$/, "").split(path.sep).join("/");
    if (data.includeInRss !== undefined && typeof data.includeInRss !== "boolean") {
      fail(`Invalid includeInRss for ${slug}`);
    }
    const date = data.date ? new Date(data.date as string).toISOString().split("T")[0] : "";
    return {
      slug, date, title: (data.title as string) || slug,
      description: (data.description as string) || "", include: data.includeInRss !== false,
    };
  }).filter((post) => post.include).sort((a, b) => b.date.localeCompare(a.date));

  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  if (items.length !== expected.length) {
    fail(`Expected ${expected.length} published items, found ${items.length}`);
  }
  const guids = new Set<string>();
  for (const [index, item] of items.entries()) {
    const post = expected[index];
    const url = escapeXml(`${siteUrl}/posts/${encodeURIComponent(post.slug)}`);
    const guid = `<guid isPermaLink="true">${url}</guid>`;
    if (!item[1].includes(`<title>${escapeXml(post.title)}</title>`)) fail(`Incorrect title or order: ${post.slug}`);
    if (!item[1].includes(`<link>${url}/</link>`)) fail(`Incorrect local link: ${post.slug}`);
    if (!item[1].includes(guid)) fail(`Changed RSS GUID: ${post.slug}`);
    if (guids.has(guid)) fail(`Duplicate RSS GUID: ${post.slug}`);
    guids.add(guid);
    const date = new Date(`${post.date}T00:00:00.000Z`);
    if (!post.date || Number.isNaN(date.getTime()) ||
        !item[1].includes(`<pubDate>${date.toUTCString()}</pubDate>`)) {
      fail(`Incorrect publication date: ${post.slug}`);
    }
    if (post.description.trim()) {
      if (!item[1].includes(`<description>${escapeXml(post.description)}</description>`)) {
        fail(`Incorrect synopsis: ${post.slug}`);
      }
    } else if (!/<description>[\s\S]*<\/description>/.test(item[1])) {
      fail(`Missing synopsis: ${post.slug}`);
    }
  }
  if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9A-Fa-f]+);)/.test(xml)) {
    fail("Found an unescaped '&' in rss.xml");
  }
  console.log(`✅ RSS validation passed (${items.length} items)`);
}

main();
