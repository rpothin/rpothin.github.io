type IconName = "panel" | "search" | "folder" | "project" | "file" | "pin" | "overview" | "book" | "sun" | "info" | "close" | "chevron" | "print";

const paths: Record<IconName, string> = {
  panel: "M3 3h18v18H3z M9 3v18",
  search: "M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15 M16 16l5 5",
  folder: "M3 6h6l2 3h10v11H3z",
  project: "M4 3h6v6H4z M14 3h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
  file: "M5 3h9l5 5v13H5z M14 3v5h5 M8 12h8 M8 16h8",
  pin: "M9 3h6 M10 3v6l-3 4v2h10v-2l-3-4V3 M12 15v6",
  overview: "M3 5l2 2 3-4 M11 5h10 M3 12l2 2 3-4 M11 12h10 M3 19l2 2 3-4 M11 19h10",
  book: "M12 5C8 3 5 3 2 4v15c3-1 6-1 10 1 4-2 7-2 10-1V4c-3-1-6-1-10 1v15",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 11v6 M12 7v1",
  close: "M6 6l12 12 M6 18L18 6",
  chevron: "M8 4l8 8-8 8",
  print: "M6 8V3h12v5 M6 17H3V8h18v9h-3 M6 14h12v7H6z M17 11h1",
};

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return <svg className={`workspace-icon ${className}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
