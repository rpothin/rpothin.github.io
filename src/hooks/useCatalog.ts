import { createContext, useContext } from "react";
import type { PostMeta, Series } from "../types";
import type { WorkCollection } from "../workTypes";

export interface Catalog {
  posts: PostMeta[];
  series: Series[];
  work: WorkCollection[];
  loading: boolean;
  error: string;
}
export const CatalogContext = createContext<Catalog>({ posts: [], series: [], work: [], loading: true, error: "" });
export function useCatalog() { return useContext(CatalogContext); }
