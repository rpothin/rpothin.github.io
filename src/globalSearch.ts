import type { PostMeta, Series } from "./types";
import type { WorkCollection } from "./workTypes";

export type GlobalSearchKind = "Article" | "Article series" | "Portfolio project" | "Work collection" | "Terraform module" | "Presentation session";
export interface GlobalSearchDocument {
  id: string;
  title: string;
  description: string;
  kind: GlobalSearchKind;
  content: string;
}

function frenchElisionTerms(text: string): string[] {
  return Array.from(text.matchAll(/(?:^|[^\p{L}\p{M}])(?:[cdjlmnst]|qu|jusqu|lorsqu|puisqu|quoiqu)['’]([\p{L}\p{M}]+)/giu), (match) => match[1]);
}

export function globalSearchDocuments(
  posts: PostMeta[],
  series: Series[],
  work: WorkCollection[],
  postContent: ReadonlyMap<string, string>,
): GlobalSearchDocument[] {
  const documents: GlobalSearchDocument[] = [
    ...posts.map((post): GlobalSearchDocument => ({
      id: `/posts/${post.slug}`, title: post.title, description: post.description,
      kind: "Article", content: `${post.tags.join(" ")} ${postContent.get(post.slug) || ""}`,
    })),
    ...series.map((item): GlobalSearchDocument => ({
      id: `/series/${item.slug}`, title: item.title, description: item.description,
      kind: "Article series", content: item.tag,
    })),
    ...work.flatMap((collection): GlobalSearchDocument[] => [
      {
        id: `/work/${collection.slug}`, title: collection.title, description: collection.summary,
        kind: collection.entries.length ? "Work collection" : "Portfolio project", content: [collection.description, ...collection.labels].join(" "),
      },
      ...collection.entries.map((entry): GlobalSearchDocument => ({
        id: `/work/${collection.slug}#${entry.slug}`, title: entry.title, description: entry.summary,
        kind: entry.kind === "module" ? "Terraform module" : "Presentation session",
        content: [entry.slug, entry.event, entry.dateLabel, entry.language, entry.attribution, entry.notes, ...(entry.labels || [])].filter(Boolean).join(" "),
      })),
    ]),
  ];
  return documents.map((document) => ({
    ...document,
    content: [document.content, ...frenchElisionTerms(`${document.title} ${document.description} ${document.content}`)].join(" "),
  }));
}
