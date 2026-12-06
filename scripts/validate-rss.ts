import fs from "node:fs";
import path from "node:path";
import { getSiteUrl } from "./site-url";

const PUBLIC_DIR = path.resolve("public");
const RSS_PATH = path.join(PUBLIC_DIR, "rss.xml");

const RSS_ITEM_LIMIT = 20;

function fail(message: string): never {
  console.error(`❌ RSS validation failed: ${message}`);
  process.exit(1);
}

function main() {
  const siteUrl = getSiteUrl();

  if (!fs.existsSync(RSS_PATH)) {
    fail(`Missing ${path.relative(process.cwd(), RSS_PATH)}`);
  }

  const xml = fs.readFileSync(RSS_PATH, "utf-8").trim();
  if (!xml) fail("rss.xml is empty");

  // Basic structure checks
  if (!xml.includes("<rss")) fail("Missing <rss> root element");
  if (!xml.includes("<channel>")) fail("Missing <channel> element");
  if (!xml.includes("</rss>")) fail("Missing </rss> closing tag");

  // Item count
  const itemCount = (xml.match(/<item>/g) || []).length;
  if (itemCount > RSS_ITEM_LIMIT) {
    fail(`Too many items (${itemCount}); expected <= ${RSS_ITEM_LIMIT}`);
  }

  const posts: { slug: string; originalUrl?: string }[] = JSON.parse(
    fs.readFileSync(path.join(PUBLIC_DIR, "posts-meta.json"), "utf-8"),
  );
  const expected = posts.filter((post) => !post.originalUrl).slice(0, RSS_ITEM_LIMIT);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  if (items.length !== expected.length) fail("RSS does not contain the expected original posts");
  const escapeXml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  for (const [index, item] of items.entries()) {
    const url = escapeXml(`${siteUrl}/posts/${encodeURIComponent(expected[index].slug)}`);
    if (!item[1].includes(`<link>${url}/</link>`)) fail(`Incorrect canonical item link: ${expected[index].slug}`);
    if (!item[1].includes(`<guid isPermaLink="true">${url}</guid>`)) fail(`Changed RSS GUID: ${expected[index].slug}`);
  }

  // Canonical URLs should be absolute and based on SITE_URL
  if (!/^https?:\/\//i.test(siteUrl)) {
    console.warn(
      `⚠️ SITE_URL looks unusual (expected http(s)://...). Validation will be lenient: ${siteUrl}`,
    );
  } else {
    const expectedPrefix = `${siteUrl}/posts/`;
    if (itemCount > 0 && !xml.includes(expectedPrefix)) {
      fail(`No item links found starting with ${expectedPrefix}`);
    }
  }

  // Common XML breakage: unescaped ampersands
  const badAmp = xml.match(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9A-Fa-f]+);)/);
  if (badAmp) {
    fail(
      "Found an unescaped '&' in rss.xml. Ensure text content is XML-escaped.",
    );
  }

  console.log(`✅ RSS validation passed (${itemCount} items)`);
}

main();
