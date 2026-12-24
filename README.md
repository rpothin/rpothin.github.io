# rpothin.github.io

A personal developer blog with a GitHub Copilot App-inspired reading experience, built with Vite, React, TypeScript, and Tailwind CSS. Content is written in Markdown and rendered statically with Shiki syntax highlighting.

## Features

- **Copilot App-like workspace** – Home starting points, Projects (series), Pinned posts for this visit, and one Posts collection under Sessions
- **Read-only Markdown canvases** – A selected Project's fixed Overview alongside closable Library and document canvases
- **Ordered series** – Shareable overviews and static pages from a validated manifest
- **Work portfolio** – Curated open-source projects, Terraform modules, and presentation sessions
- **Dark / Light theme** – Toggle with localStorage persistence
- **Accessible by default** – Skip link, ARIA landmarks, keyboard navigation, focus management, screen-reader live regions
- **Shiki syntax highlighting** – Same engine VS Code uses, rendered at build time
- **Client-side search** – Site-wide Lunr search plus the Library's post-only filters
- **Static output** – Fast CDN-friendly pages with minimal JavaScript

## Tech Stack

| Layer     | Tool                                         |
| --------- | -------------------------------------------- |
| Framework | Vite + React + TypeScript                    |
| Styling   | Tailwind CSS v4 and reader theme variables |
| Markdown  | markdown-it + @shikijs/markdown-it           |
| Search    | Lunr.js (pre-built index)                    |
| Routing   | React Router (BrowserRouter)                 |
| Hosting   | GitHub Pages via GitHub Actions              |

## Getting Started

```bash
# Install dependencies
npm ci

# Build content (file tree, search index, rendered HTML)
npm run build:content

# Start development server
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

## Adding Content

1. Create a `.md` file under `content/posts/` with YAML frontmatter:

```markdown
---
title: My New Post
date: 2026-03-01
tags: [example, tutorial]
description: A short description of the post
---

# My New Post

Post content here…
```

2. Run `npm run build:content` (or `npm run build` which runs it automatically).

Files in `content/posts/` are published content; keep drafts elsewhere.

## Series

`content/series.json` is the source of truth for series slugs, titles,
descriptions, existing series tags, and explicitly ordered published post slugs.
The content build validates unique safe slugs, nonempty descriptions, membership,
and order, then produces `public/series.json` for the reader navigation.
The page build uses the same manifest for crawlable overview pages, social
metadata, canonicals, and sitemap URLs. Keep every tagged installment in its
manifest entry; missing or duplicate posts fail the build. The manifest is under
`content/`, already covered by deployment workflow path filters.

Open-document navigation is kept in React memory only. Article URLs, not document
IDs, remain authoritative on reload and browser history navigation. Library
filters use URL query parameters. The original welcome post is historical
context, not instructions for the current interface.

Home at `/` offers useful starting points without a chat or composer. The
Library at `/library/` presents all actual posts in one compact Sessions-style
table, with real publication dates, topics, details, and pinning. The Sessions
section and Library link both open it. The former `/home/` URL redirects to Home.
Pins also last only for the current visit. Selecting a Project opens its fixed
Overview; articles belonging to a Project also show its Overview on direct
links. Standalone articles and unrelated pages use a neutral workspace. Library remains open across
navigation until closed, preserving its last filter URL. Closing the active last
canvas returns to the selected Overview if present, or Home. Browser history can
reopen a previously closed URL. No agent activity or editor
controls are simulated. Supporting Markdown documents and article canvases use
the available workspace width, with responsive padding and contained code overflow.

## Search discovery

The Work area at `/work/` is separate from article-series Projects. Its
version-controlled source is `content/work.json`; entries link to their original
repositories and resources rather than duplicating their media. The content
build validates slugs, links, and related reading before producing the catalog.
Update descriptions, caveats, event details, and links manually when sources
change; no live GitHub data is fetched. Each module and session has a stable
fragment link on its collection page. Keep existing collection and entry slugs
stable so shared links continue to work. The Work list shows projects and
collections, with modules and sessions inside their collections. Its collapsed
filter panel offers category, label, and text filters stored in the URL;
selecting a row opens a detail view, and its Work breadcrumb returns to the
filtered list. Individual entries retain their fragment URLs. Collection labels
and verified session-specific labels are curated in `content/work.json`.
Approximate session years come from the presentation archive; event-date ranges
are identified as such. The archive's [2020 Hack4Good submission](https://github.com/rpothin/Presentations/tree/main/20200502_VirtualHack4GoodMBAS)
is a team solution presented to judges rather than an audience session, so it
is not listed among talks and workshops.

Search at `/search/` indexes published articles (including their text),
article series, work collections, individual modules, and talk sessions.
Result labels distinguish these kinds and grouped results link directly to their
entries. Search needs JavaScript; static Work and article pages remain
browsable without it. The separate Library search and its URL filters remain
post-only.

The production build generates HTML pages with article content and metadata for
each published post and Work collection, plus a `/sitemap.xml` covering posts and the main pages.
The sitemap aids discovery but does not guarantee indexing. Set `SITE_URL` to
the public site origin when building; it also controls canonical links and RSS.
Migrated posts have self-canonical pages in the sitemap. Their provenance does
not determine RSS eligibility.

## RSS Feed

This blog publishes an **RSS 2.0** feed at:

- `/rss.xml`

The feed is generated during the content build step (`scripts/build-content.ts`)
and includes all published posts by default, including migrated posts, in
publication-date order. Items link to the local article and use the frontmatter
`description` as their summary. Set `includeInRss: false` in a post's
frontmatter only for a genuine rights or editorial exclusion; omit it otherwise.
Provenance fields remain independent of feed inclusion and canonical choices.

> [!NOTE]
> When this expanded feed is first deployed, subscribers may discover the
> 31 older migrated posts as a one-time historical backfill.

### Canonical URLs

RSS requires absolute URLs. You can set the base site URL via the `SITE_URL` environment variable.

- Copy `.env.example` to `.env` and adjust `SITE_URL` as needed.

If `SITE_URL` is not set, the generator falls back to `https://rpothin.github.io`.

## Project Structure

```
├── content/              # Markdown source files
│   ├── about.md
│   ├── privacy.md
│   ├── tips.md
│   └── posts/
├── docs/                 # Maintenance notes (accessibility, icons, images, videos)
├── scripts/
│   └── build-content.ts  # Generates file-tree, search index, rendered HTML
├── src/
│   ├── components/       # CatalogProvider, MarkdownRenderer, AudioPlayer
│   ├── hooks/            # useTheme, useSearch, useCatalog
│   ├── pages/            # Article library, PostPage, SeriesPage, supporting pages
│   └── types.ts
├── .devcontainer/        # Codespaces configuration
└── .github/workflows/    # CI/CD pipeline
```

## Feedback

Use [Discussions](https://github.com/rpothin/rpothin.github.io/discussions) for questions, ideas, feedback, and suggested corrections about the blog. Issues are not used for this repository; I make any resulting updates through my own pull requests.

To report a security vulnerability privately, follow the [security policy](SECURITY.md).

## License

[MIT](LICENSE)
