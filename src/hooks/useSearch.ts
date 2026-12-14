import { useCallback, useEffect, useMemo, useState } from "react";
import lunr from "lunr";
import type { PostMeta, SearchResult } from "../types";

export function useSearch(externalQuery?: string) {
  const [queryState, setQueryState] = useState("");
  const [data, setData] = useState<{ index: lunr.Index; posts: Map<string, PostMeta> } | null>(null);
  const [loadError, setLoadError] = useState("");
  const query = externalQuery ?? queryState;
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [indexRes, metaRes] = await Promise.all([
          fetch("/search-index.json", { signal: controller.signal }),
          fetch("/posts-meta.json", { signal: controller.signal }),
        ]);
        if (!indexRes.ok || !metaRes.ok) throw new Error("Search data request failed");
        const index = lunr.Index.load(await indexRes.json());
        const posts: PostMeta[] = await metaRes.json();
        if (!controller.signal.aborted) setData({ index, posts: new Map(posts.map((post) => [`posts/${post.slug}`, post])) });
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          console.error("Failed to load search index:", error);
          setLoadError("Search is unavailable. Please reload to try again.");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const search = useMemo((): { results: SearchResult[]; error: string } => {
    if (!query.trim() || !data) return { results: [], error: "" };
    try {
      return {
        results: data.index.search(query).map((result) => {
          const post = data.posts.get(result.ref);
          return {
            ref: result.ref, score: result.score,
            title: post?.title || (result.ref === "about" ? "About" : result.ref),
            description: post?.description || "",
            date: post?.date || "", tags: post?.tags || [],
          };
        }),
        error: "",
      };
    } catch {
      return { results: [], error: "That search could not be understood. Try a simple keyword." };
    }
  }, [query, data]);
  const setQuery = useCallback((value: string) => setQueryState(value), []);
  return { query, setQuery, results: search.results, isLoading: !data && !loadError, error: loadError || search.error };
}
