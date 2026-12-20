export interface TreeNode {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: TreeNode[];
}

export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  description: string;
  audioUrl?: string;
  originalUrl?: string;
  originalPlatform?: string;
}

export interface SearchResult {
  ref: string;
  score: number;
  title: string;
  description: string;
  date: string;
  tags: string[];
}

export interface Series {
  slug: string;
  title: string;
  description: string;
  tag: string;
  posts: string[];
}
