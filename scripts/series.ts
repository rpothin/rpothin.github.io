import fs from "node:fs";
import type { PostMeta, Series } from "../src/types";

export function validateSeries(input: unknown, posts: PostMeta[]): Series[] {
  if (!Array.isArray(input)) throw new Error("Series manifest must be an array");
  const slugs = new Set<string>();
  const tags = new Set<string>();
  const published = new Map(posts.map((post) => [post.slug, post]));
  return input.map((value: unknown) => {
    if (!value || typeof value !== "object") throw new Error("Invalid series entry");
    const entry = value as Record<string, unknown>;
    const { slug, title, description, tag, posts: order } = entry;
    if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slugs.has(slug)) {
      throw new Error(`Invalid or duplicate series slug: ${String(slug)}`);
    }
    if (typeof title !== "string" || !title.trim() || typeof description !== "string" || !description.trim()) {
      throw new Error(`Series ${slug} needs title and description`);
    }
    if (typeof tag !== "string" || !tag.startsWith("series-") || tags.has(tag)) {
      throw new Error(`Invalid or duplicate series tag: ${slug}`);
    }
    if (!Array.isArray(order) || !order.length || new Set(order).size !== order.length) {
      throw new Error(`Series ${slug} needs a nonempty, unique post order`);
    }
    const members = order.map((postSlug: unknown) => {
      if (typeof postSlug !== "string" || !published.has(postSlug)) {
        throw new Error(`Unknown published post in ${slug}: ${String(postSlug)}`);
      }
      const post = published.get(postSlug)!;
      if (!post.tags.includes(tag)) throw new Error(`Post ${postSlug} lacks ${tag}`);
      return postSlug;
    });
    const tagged = posts.filter((post) => post.tags.includes(tag));
    if (tagged.some((post) => !members.includes(post.slug))) {
      throw new Error(`Series ${slug} omits a tagged post`);
    }
    slugs.add(slug);
    tags.add(tag);
    return { slug, title, description, tag, posts: members };
  });
}

export function readSeries(posts: PostMeta[]): Series[] {
  return validateSeries(JSON.parse(fs.readFileSync("content/series.json", "utf-8")), posts);
}
