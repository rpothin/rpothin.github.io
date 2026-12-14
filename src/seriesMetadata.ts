import type { PostMeta, Series } from "./types";

export function seriesMetadata(series: Series, posts: PostMeta[]) {
  const bySlug = new Map(posts.map((post) => [post.slug, post]));
  const members = series.posts.map((slug) => {
    const post = bySlug.get(slug);
    if (!post) throw new Error(`Missing post ${slug} in series ${series.slug}`);
    return post;
  });
  const commonTopics = (members[0]?.tags ?? []).filter((tag) =>
    !tag.startsWith("series-") && members.every((post) => post.tags.includes(tag)),
  );
  const latestPublication = members.map((post) => post.date).filter(Boolean).sort().at(-1);
  return { count: members.length, latestPublication, commonTopics };
}
