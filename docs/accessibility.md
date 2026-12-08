# Accessibility

## Reader navigation

The live shell is implemented in `src/App.tsx` and styled in `src/App.css`.
It provides named main, project, pinned-post, post-collection, workspace-surface,
and open-document navigation landmarks plus one `main` reading
region. Decorative line icons and the avatar
are hidden from assistive technology.

Open documents are **semantic links**, not an ARIA tab widget. Each link remains
a normal browser link, and the current document has `aria-current="page"`.
Separate named buttons close documents. Closing the active document navigates
to an adjacent one; closing the last returns to the selected project Overview,
or Home without a selected project. Closing an inactive
document moves focus to a remaining document link. Nothing is stored for
document restoration across reloads. The selected project's Overview is a
nonclosable surface; Library is a closable document that survives route changes
until closed and preserves its last filter query. Direct article routes start
without a selected project. Browser history can reopen a closed route.

At narrow widths, Menu exposes an inline navigation region using
`aria-expanded` and `aria-controls`. It is not a modal, so no focus trap is
needed. Selecting a page closes the menu and route navigation focuses main.

## Skip link and focus

The first body element in `index.html` is a skip link to `main-content`.
Its inline focus handlers expose it without depending on stylesheet loading.
React focuses main on pathname changes; `tabIndex="-1"` keeps main out of
the normal Tab sequence. All interactive controls have visible keyboard
focus rings via `:focus-visible`. Links and buttons use native keyboard behavior.

## Search and series

`src/pages/HomePage.tsx` labels search, topic, and sort controls. Search uses
the existing full-text Lunr index. Result counts and loading state use a polite
status region. Invalid queries, content loading errors, and unavailable search
are exposed rather than presented as empty success. Clear resets the library.
Series, pinned, topic and sort changes participate in browser history; typing updates the
current URL without adding a history entry for each character.

Home provides real links to the Library, Projects, author page and recent posts,
without chat controls. Reading Guide, About, Privacy and RSS appear in top sidebar
navigation; About links to the still-accessible Resume. Projects and Sessions
headings are links to the project list and Library.
The Sessions-style Library uses a semantic table with column headers, one Posts
group, and a named expand/collapse button controlling its row group. Descriptions
are available in native Details disclosures. Publication dates move into the
name cell on narrow screens; full article names remain accessible even when
desktop styling truncates them.

Pin buttons expose their state through `aria-pressed`. Pins exist only in page
memory for this visit; no storage or server synchronization is implied.

Project Overviews use ordered lists and ordinary article links inside a native
Articles disclosure. Under Sessions, a single Posts collection links directly to
Library. Its adjacent named expand/collapse button has `aria-expanded` and
`aria-controls`; collapsing never navigates. Different Project icon shapes and
colors supplement visible series titles rather than replacing them. The manifest
validator rejects missing, duplicate, unpublished, or incorrectly tagged
members. The static HTML contains the same reading order for non-JavaScript
readers and crawlers.

## Markdown and media

`MarkdownRenderer` preserves semantic headings, lists, tables, image alt text,
and GitHub-style alerts. External links include an accessible new-tab
annotation. Modified clicks on links retain browser behavior; audio, image,
RSS and other downloads are not intercepted as app routes.

Code blocks retain Shiki's dual-theme highlighting and labeled copy buttons.
Images scale to their container; code blocks scroll horizontally instead of
widening the page. Audio uses the existing player and published audio URLs.
Discussion links remain accessible external links.

## Reflow, themes, and printing

The sidebar becomes inline mobile navigation below 768px. Filters wrap,
post dates move below names, and the fixed-surface/document strip scrolls
independently. The desktop sidebar hide/restore controls are named buttons.
Dark and light palettes provide readable text and focus indicators without
using color alone to indicate the current page. Reduced-motion preferences
disable the small navigation transitions.

Supporting documents and article Markdown fill the workspace width, with no
character-width cap or centered narrow wrapper. Responsive padding, line height,
wrapping, responsive images and independently scrolling code preserve reflow.

The read-only canvas has a sticky document header with functional Pin and Print
buttons, not an editing toolbar. Print styles remove navigation, filters, topic
controls, audio and copy
buttons, release the reading area's scroll constraints, and select light
syntax colors. Verify representative long articles, tables, images and code
blocks when changing reader styles.

The old ActivityBar, FileExplorer, SearchPanel and TabBar components are no
longer mounted by the reader shell; they are not the live accessibility model.
