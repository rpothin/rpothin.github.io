import type { PostMeta, Series } from "./types";

export function projectForRoute(route: string, series: Series[]): Series | undefined {
  const normalized = route.replace(/\/+$/, "");
  if (normalized.startsWith("/series/")) return series.find((item) => normalized === `/series/${item.slug}`);
  if (!normalized.startsWith("/posts/")) return undefined;
  const slug = normalized.slice("/posts/".length);
  const memberships = series.filter((item) => item.posts.includes(slug));
  return memberships.length === 1 ? memberships[0] : undefined;
}

export function postGroups(posts: PostMeta[], series: Series[]) {
  const groups = series.map((item) => ({
    id: `series/${item.slug}`, title: item.title, series: item,
    posts: posts.filter((post) => item.posts.includes(post.slug)),
  }));
  const standalone = posts.filter((post) => !series.some((item) => item.posts.includes(post.slug)));
  return [...groups, { id: "standalone", title: "Other posts", series: undefined, posts: standalone }]
    .filter((group) => group.posts.length);
}
