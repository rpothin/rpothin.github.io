import type { Series } from "./types";

export function projectForRoute(route: string, series: Series[]): Series | undefined {
  const normalized = route.replace(/\/+$/, "");
  if (normalized.startsWith("/series/")) return series.find((item) => normalized === `/series/${item.slug}`);
  if (!normalized.startsWith("/posts/")) return undefined;
  const slug = normalized.slice("/posts/".length);
  const memberships = series.filter((item) => item.posts.includes(slug));
  return memberships.length === 1 ? memberships[0] : undefined;
}
