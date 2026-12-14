import type { Series } from "./types";

export interface DocumentLink { path: string; title: string; search?: string }
export type CanvasKind = "library" | "article" | "error";

export function updateLibrary(documents: DocumentLink[], search: string): DocumentLink[] {
  const existing = documents.find((doc) => doc.path === "/library");
  if (existing?.search === search) return documents;
  const library = { path: "/library", title: "Library", search };
  return existing ? documents.map((doc) => doc.path === "/library" ? library : doc) : [...documents, library];
}

export function closeCanvas(documents: DocumentLink[], path: string, projectSlug?: string) {
  const index = documents.findIndex((doc) => doc.path === path);
  const remaining = documents.filter((doc) => doc.path !== path);
  const next = remaining[Math.min(index, remaining.length - 1)];
  return { remaining, next, destination: next ? `${next.path}${next.search || ""}` : projectSlug ? `/series/${projectSlug}` : "/" };
}

export function projectForRoute(route: string, series: Series[]): Series | undefined {
  const normalized = route.replace(/\/+$/, "");
  if (normalized.startsWith("/series/")) return series.find((item) => normalized === `/series/${item.slug}`);
  if (!normalized.startsWith("/posts/")) return undefined;
  const slug = normalized.slice("/posts/".length);
  return series.find((item) => item.posts.includes(slug));
}

export function displayPostTitle(title: string, project?: Series): string {
  if (!project) return title;
  const prefix = new RegExp(`^${project.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[—–-]\\s*`, "i");
  const suffix = title.replace(prefix, "");
  return suffix === title ? title : `${project.title} — ${suffix}`;
}

export function shouldRegisterCanvas(kind: CanvasKind | undefined): boolean {
  return kind === "library" || kind === "article" || kind === "error";
}

export function canvasKindForRoute(path: string): Exclude<CanvasKind, "error"> | undefined {
  const normalized = path.replace(/\/+$/, "") || "/";
  if (normalized === "/library") return "library";
  if (/^\/posts\/[^/]+$/.test(normalized)) return "article";
  return undefined;
}
