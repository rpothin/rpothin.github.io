import type { WorkCollection, WorkEntry } from "./workTypes";

export type WorkCategory = "projects" | "collections" | "modules" | "talks";
export type WorkFilter = "all" | WorkCategory;
export interface WorkItem {
  collection: WorkCollection;
  entry?: WorkEntry;
  category: WorkCategory;
  title: string;
  summary: string;
  labels: string[];
  context: string;
}

function entrySearchText(entry: WorkEntry): string {
  return [entry.title, entry.summary, entry.slug, entry.event, entry.dateLabel, entry.language, entry.attribution, entry.notes, ...(entry.labels || [])]
    .filter(Boolean).join(" ").toLocaleLowerCase();
}

export function matchingWorkEntries(item: WorkItem, query: string): WorkEntry[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle || item.entry) return [];
  return item.collection.entries.filter((entry) => entrySearchText(entry).includes(needle));
}

export function shouldFocusWorkCollection(
  previous: { pathname: string; hash: string },
  current: { pathname: string; hash: string },
  collection: WorkCollection | undefined,
): boolean {
  return Boolean(collection && previous.pathname === current.pathname && !current.hash
    && collection.entries.some((entry) => `#${entry.slug}` === previous.hash));
}

export function workItems(collections: WorkCollection[]): WorkItem[] {
  return [
    ...collections.map((collection): WorkItem => ({
      collection,
      category: collection.entries.length ? "collections" : "projects",
      title: collection.title,
      summary: collection.summary,
      labels: [...new Set([collection.entries.length ? "Collection" : "Project", ...collection.labels])],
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
      labels: entry.kind === "module"
        ? [...new Set(["Terraform module", ...collection.labels, ...(entry.labels || [])])]
        : [...new Set(["Session", ...(entry.labels || [])])],
      context: [entry.event || collection.title, entry.dateLabel].filter(Boolean).join(" · "),
    }))),
  ];
}

export function filterWorkItems(items: WorkItem[], filter: WorkFilter | null, query: string, label = ""): WorkItem[] {
  if (!filter) return [];
  const needle = query.trim().toLocaleLowerCase();
  return items.filter((item) => {
    const entryKind = item.collection.entries[0]?.kind;
    const matchesType = filter === "all" || item.category === filter
      || (!item.entry && filter === "modules" && entryKind === "module")
      || (!item.entry && filter === "talks" && entryKind === "talk");
    if (!matchesType || (label && !item.labels.includes(label))) return false;
    const children = item.entry ? [] : item.collection.entries.map(entrySearchText);
    const text = [
      item.title, item.summary, ...item.labels, item.context, item.collection.title, ...children,
      item.entry?.slug, item.entry?.language, item.entry?.attribution, item.entry?.notes,
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return !needle || text.includes(needle);
  });
}

export function workLabels(items: WorkItem[]): string[] {
  return [...new Set(items.flatMap((item) => item.labels))].sort((a, b) => a.localeCompare(b));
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
