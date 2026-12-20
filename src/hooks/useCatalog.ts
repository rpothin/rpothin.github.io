import { createContext, useContext } from "react";
import type { PostMeta, Series } from "../types";

export interface Catalog {
  posts: PostMeta[];
  series: Series[];
  loading: boolean;
  error: string;
}
export const CatalogContext = createContext<Catalog>({ posts: [], series: [], loading: true, error: "" });
export function useCatalog() { return useContext(CatalogContext); }
