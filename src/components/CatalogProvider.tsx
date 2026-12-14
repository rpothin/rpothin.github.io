import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { PostMeta, Series } from "../types";
import { CatalogContext } from "../hooks/useCatalog";
import type { Catalog } from "../hooks/useCatalog";

declare global {
  interface Window {
    __BLOG_CATALOG__?: { posts: PostMeta[]; series: Series[] };
  }
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog>(() => {
    const embedded = window.__BLOG_CATALOG__;
    return embedded
      ? { ...embedded, loading: false, error: "" }
      : { posts: [], series: [], loading: true, error: "" };
  });
  useEffect(() => {
    if (window.__BLOG_CATALOG__) return;
    const controller = new AbortController();
    const load = async (url: string) => {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`Unable to load ${url}: ${response.status}`);
      return response.json();
    };
    Promise.all([load("/posts-meta.json"), load("/series.json")])
      .then(([posts, series]: [PostMeta[], Series[]]) => setCatalog({ posts, series, loading: false, error: "" }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error);
          setCatalog({ posts: [], series: [], loading: false, error: "Unable to load the article library. Please reload to try again." });
        }
      });
    return () => controller.abort();
  }, []);
  return <CatalogContext value={catalog}>{children}</CatalogContext>;
}
