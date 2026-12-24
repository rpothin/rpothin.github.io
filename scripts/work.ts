import fs from "node:fs";
import type { PostMeta, Series } from "../src/types";
import type { WorkCollection, WorkEntry, WorkLink } from "../src/workTypes";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} must be a nonempty string`);
  }
  return value;
}

function safeSlug(value: unknown, field: string): string {
  const slug = requiredString(value, field);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${field} must be a safe lowercase slug: ${slug}`);
  }
  return slug;
}

function readLinks(value: unknown, field: string): WorkLink[] {
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  const urls = new Set<string>();
  return value.map((item: unknown, index: number) => {
    const itemField = `${field}[${index}]`;
    if (!isRecord(item)) throw new Error(`${itemField} must be an object`);
    const label = requiredString(item.label, `${itemField}.label`);
    const url = requiredString(item.url, `${itemField}.url`);
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error(`${itemField}.url must be an absolute HTTP(S) URL`);
    }
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
      throw new Error(`${itemField}.url must be an absolute HTTP(S) URL`);
    }
    if (urls.has(url)) throw new Error(`${field} contains duplicate URL: ${url}`);
    urls.add(url);
    return { label, url };
  });
}

function optionalString(value: UnknownRecord, key: string, field: string): string | undefined {
  if (value[key] === undefined) return undefined;
  return requiredString(value[key], `${field}.${key}`);
}

function readLabels(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  const seen = new Set<string>();
  return value.map((item: unknown) => {
    const label = requiredString(item, `${field} item`).trim();
    const key = label.toLocaleLowerCase();
    if (seen.has(key)) throw new Error(`${field} contains duplicate label: ${label}`);
    seen.add(key);
    return label;
  });
}

function readEntry(value: unknown, field: string): WorkEntry {
  if (!isRecord(value)) throw new Error(`${field} must be an object`);
  const slug = safeSlug(value.slug, `${field}.slug`);
  const title = requiredString(value.title, `${field}.title`);
  const summary = requiredString(value.summary, `${field}.summary`);
  if (value.kind !== "module" && value.kind !== "talk") {
    throw new Error(`${field}.kind must be "module" or "talk"`);
  }
  const entry: WorkEntry = {
    slug,
    title,
    summary,
    kind: value.kind,
    links: readLinks(value.links, `${field}.links`),
  };
  if (value.labels !== undefined) entry.labels = readLabels(value.labels, `${field}.labels`);
  for (const key of ["dateLabel", "event", "language", "attribution", "notes"] as const) {
    const optional = optionalString(value, key, field);
    if (optional !== undefined) entry[key] = optional;
  }
  return entry;
}

function readReferences(
  value: unknown,
  field: string,
  available: Set<string>,
): string[] {
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  const seen = new Set<string>();
  return value.map((item: unknown) => {
    const slug = requiredString(item, `${field} item`);
    if (seen.has(slug)) throw new Error(`${field} contains duplicate reference: ${slug}`);
    if (!available.has(slug)) throw new Error(`${field} references unknown item: ${slug}`);
    seen.add(slug);
    return slug;
  });
}

export function validateWork(input: unknown, posts: PostMeta[], series: Series[]): WorkCollection[] {
  if (!Array.isArray(input)) throw new Error("Work manifest must be an array");
  const publishedPosts = new Set(posts.map((post) => post.slug));
  const publishedSeries = new Set(series.map((item) => item.slug));
  const collectionSlugs = new Set<string>();

  return input.map((value: unknown, index: number) => {
    const field = `Work collection ${index}`;
    if (!isRecord(value)) throw new Error(`${field} must be an object`);
    const slug = safeSlug(value.slug, `${field}.slug`);
    if (collectionSlugs.has(slug)) throw new Error(`Duplicate work collection slug: ${slug}`);
    collectionSlugs.add(slug);

    const title = requiredString(value.title, `${field}.title`);
    const summary = requiredString(value.summary, `${field}.summary`);
    const description = requiredString(value.description, `${field}.description`);
    if (!Array.isArray(value.entries)) throw new Error(`${field}.entries must be an array`);
    const entrySlugs = new Set<string>();
    const entries = value.entries.map((entry: unknown, entryIndex: number) => {
      const parsed = readEntry(entry, `${field}.entries[${entryIndex}]`);
      if (entrySlugs.has(parsed.slug)) {
        throw new Error(`Duplicate work entry slug in ${slug}: ${parsed.slug}`);
      }
      entrySlugs.add(parsed.slug);
      return parsed;
    });
    if (entries.some((entry) => entry.kind !== entries[0].kind)) {
      throw new Error(`Work collection ${slug} must not mix modules and talks`);
    }

    const collection: WorkCollection = {
      slug,
      title,
      summary,
      description,
      labels: readLabels(value.labels, `${field}.labels`),
      links: readLinks(value.links, `${field}.links`),
      entries,
      relatedPosts: readReferences(value.relatedPosts, `${field}.relatedPosts`, publishedPosts),
      relatedSeries: readReferences(value.relatedSeries, `${field}.relatedSeries`, publishedSeries),
    };
    return collection;
  });
}

export function readWork(posts: PostMeta[], series: Series[]): WorkCollection[] {
  return validateWork(JSON.parse(fs.readFileSync("content/work.json", "utf-8")), posts, series);
}
