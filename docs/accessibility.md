# Accessibility

## Reader navigation

The live shell is implemented in `src/App.tsx` and styled in `src/App.css`.
It provides named main, series, supporting-page, and open-document navigation
landmarks plus one `main` reading region. Decorative symbols and the avatar
are hidden from assistive technology.

Open documents are **semantic links**, not an ARIA tab widget. Each link remains
a normal browser link, and the current document has `aria-current="page"`.
Separate named buttons close documents. Closing the active document navigates
to an adjacent one; closing the last returns to Articles. Closing an inactive
document moves focus to a remaining document link. Nothing is stored for
document restoration across reloads.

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
Topic and sort changes participate in browser history; typing updates the
current URL without adding a history entry for each character.

Series overviews use ordered lists and ordinary article links. The manifest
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
article dates move below text, and open documents scroll independently.
Dark and light palettes provide readable text and focus indicators without
using color alone to indicate the current page. Reduced-motion preferences
disable the small navigation transitions.

Print styles remove navigation, filters, topic controls, audio and copy
buttons, release the reading area's scroll constraints, and select light
syntax colors. Verify representative long articles, tables, images and code
blocks when changing reader styles.

The old ActivityBar, FileExplorer, SearchPanel and TabBar components are no
longer mounted by the reader shell; they are not the live accessibility model.
