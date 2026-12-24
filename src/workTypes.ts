export interface WorkLink {
  label: string;
  url: string;
}

export interface WorkEntry {
  slug: string;
  title: string;
  summary: string;
  kind: "module" | "talk";
  links: WorkLink[];
  dateLabel?: string;
  event?: string;
  language?: string;
  attribution?: string;
  notes?: string;
}

export interface WorkCollection {
  slug: string;
  title: string;
  summary: string;
  description: string;
  links: WorkLink[];
  entries: WorkEntry[];
  relatedPosts: string[];
  relatedSeries: string[];
}
