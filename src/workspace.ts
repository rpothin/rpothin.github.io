import type { Series } from "./types";

export interface DocumentLink { path: string; title: string; search?: string }

export function updateLibrary(documents: DocumentLink[], search: string): DocumentLink[] {
  const existing = documents.find((doc) => doc.path === "/");
  if (existing?.search === search) return documents;
  const library = { path: "/", title: "Library", search };
  return existing ? documents.map((doc) => doc.path === "/" ? library : doc) : [...documents, library];
}

export function closeCanvas(documents: DocumentLink[], path: string, projectSlug?: string) {
  const index = documents.findIndex((doc) => doc.path === path);
  const remaining = documents.filter((doc) => doc.path !== path);
  const next = remaining[Math.min(index, remaining.length - 1)];
  return { remaining, next, destination: next ? `${next.path}${next.search || ""}` : projectSlug ? `/series/${projectSlug}` : "/home" };
}

export function projectForRoute(route: string, series: Series[], selectedSlug?: string): Series | undefined {
  const normalized = route.replace(/\/+$/, "");
  if (normalized.startsWith("/series/")) return series.find((item) => normalized === `/series/${item.slug}`);
  if (!normalized.startsWith("/posts/")) return undefined;
  const slug = normalized.slice("/posts/".length);
  return series.find((item) => item.slug === selectedSlug && item.posts.includes(slug));
}
