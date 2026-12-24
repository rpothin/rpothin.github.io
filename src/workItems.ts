import type { WorkCollection, WorkEntry } from "./workTypes";

export type WorkCategory = "projects" | "collections" | "modules" | "talks";
export type WorkFilter = "all" | WorkCategory;
export interface WorkItem {
  collection: WorkCollection;
  entry?: WorkEntry;
  category: WorkCategory;
  title: string;
  summary: string;
  label: string;
  context: string;
}

export function workItems(collections: WorkCollection[]): WorkItem[] {
  return [
    ...collections.map((collection): WorkItem => ({
      collection,
      category: collection.entries.length ? "collections" : "projects",
      title: collection.title,
      summary: collection.summary,
      label: collection.entries.length ? "Collection" : "Project",
      context: collection.entries.length
        ? `${collection.entries.length} ${collection.entries[0].kind === "module" ? "modules" : "sessions"}`
        : "Open source",
    })),
    ...collections.flatMap((collection) => collection.entries.map((entry): WorkItem => ({
      collection,
      entry,
      category: entry.kind === "module" ? "modules" : "talks",
      title: entry.title,
      summary: entry.summary,
      label: entry.kind === "module" ? "Terraform module" : "Talk or workshop",
      context: [entry.event || collection.title, entry.dateLabel].filter(Boolean).join(" · "),
    }))),
  ];
}

export function filterWorkItems(items: WorkItem[], filter: WorkFilter | null, query: string): WorkItem[] {
  if (!filter) return [];
  const needle = query.trim().toLocaleLowerCase();
  return items.filter((item) => {
    if (filter !== "all" && item.category !== filter) return false;
    const text = [
      item.title, item.summary, item.label, item.context, item.collection.title,
      item.entry?.slug, item.entry?.language, item.entry?.attribution, item.entry?.notes,
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return !needle || text.includes(needle);
  });
}

export function workFilter(value: string | null): WorkFilter | null {
  if (!value || value === "all") return "all";
  if (value === "projects" || value === "collections" || value === "modules" || value === "talks") return value;
  return null;
}

export function workDetailUrl(item: WorkItem, search = ""): string {
  return `/work/${item.collection.slug}${search}${item.entry ? `#${item.entry.slug}` : ""}`;
}

export function workListUrl(search = ""): string {
  return `/work${search}`;
}
