export interface RssPost {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  description: string;
  includeInRss?: boolean;
}

export function readRssPreference(value: unknown, slug: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") {
    throw new Error(`Post "${slug}": includeInRss must be a boolean`);
  }
  return value;
}

function xmlEscape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function truncateText(text: string, maxLen: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= maxLen) return t;
  const slice = t.slice(0, Math.max(0, maxLen - 1));
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${cut}…`;
}

export function buildRss(
  posts: RssPost[],
  plainTextBySlug: ReadonlyMap<string, string>,
  siteUrl: string,
  lastBuildDate: string,
): { xml: string; itemCount: number } {
  const included = posts.filter((post) => post.includeInRss !== false);
  const items = included.map((post) => {
    const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}/`;
    const date = new Date(`${post.date}T00:00:00.000Z`);
    const pubDate = post.date && !Number.isNaN(date.getTime()) ? date.toUTCString() : null;
    const summary = post.description.trim()
      ? post.description
      : truncateText(plainTextBySlug.get(post.slug) || "", 240);
    const categories = post.tags
      .filter((tag) => typeof tag === "string" && tag.trim().length > 0)
      .map((tag) => `      <category>${xmlEscape(tag.trim())}</category>`)
      .join("\n");

    return [
      "    <item>",
      `      <title>${xmlEscape(post.title || post.slug)}</title>`,
      `      <link>${xmlEscape(postUrl)}</link>`,
      `      <guid isPermaLink="true">${xmlEscape(postUrl.slice(0, -1))}</guid>`,
      pubDate ? `      <pubDate>${xmlEscape(pubDate)}</pubDate>` : null,
      `      <description>${xmlEscape(summary)}</description>`,
      categories || null,
      "    </item>",
    ].filter((line): line is string => Boolean(line)).join("\n");
  }).join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    `    <title>${xmlEscape("Raphael Pothin - Developer Blog")}</title>`,
    `    <link>${xmlEscape(`${siteUrl}/`)}</link>`,
    `    <description>${xmlEscape("Raphael Pothin's developer blog about Power Platform, GitHub, and open source")}</description>`,
    "    <language>en</language>",
    `    <lastBuildDate>${xmlEscape(lastBuildDate)}</lastBuildDate>`,
    items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return { xml, itemCount: included.length };
}
