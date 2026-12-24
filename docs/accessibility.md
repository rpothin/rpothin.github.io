# Accessibility

## Reader navigation

The live shell is implemented in `src/App.tsx` and styled in `src/App.css`.
It provides named main, project, pinned-post, Sessions, workspace-surface,
and open-document navigation landmarks plus one `main` reading
region. Decorative line icons and the avatar
are hidden from assistive technology.

Only the Library, articles, and explicit not-found pages use closable
documents. About, Resume, Reading Guide, and Privacy are tabless supporting
destinations.
Open documents are **semantic links**, not an ARIA tab widget. Each link remains
a normal browser link, and the current document has `aria-current="page"`.
Separate named buttons close documents. Closing the active document navigates
to an adjacent one; closing the last returns to the selected project Overview,
or Home without a selected project. Closing an inactive
document moves focus to a remaining document link. Nothing is stored for
document restoration across reloads. The selected project's Overview is a
nonclosable surface; Library is a closable document that survives route changes
until closed and preserves its last filter query. Direct article routes derive
their selected project from series membership. Browser history can reopen a
closed route.

At narrow widths, Menu opens a modal navigation drawer with backdrop, close
button and Escape support. Keyboard focus is contained while it is open and
returns to Menu when dismissed; route navigation closes it and focuses main.

## Skip link and focus

The first body element in `index.html` is a skip link to `main-content`.
Its inline focus handlers expose it without depending on stylesheet loading.
React focuses main on client-side pathname changes, not initial page load;
`tabIndex="-1"` keeps main out of the normal Tab sequence. All interactive controls have visible keyboard
focus rings via `:focus-visible`. Links and buttons use native keyboard behavior.

## Search and series

The separate site-wide Search page has a labeled search field, result-kind
labels, status and error messages, and ordinary links to articles, series,
Work collections, modules, and talks. Module and talk links target individual
entries within their collection. Work pages and entry content are also present
in the generated static HTML. The sidebar provides Search and Work links on
desktop and in the mobile drawer.

Work provides an initially collapsed filter panel with a named icon button that
exposes its expanded state and active-filter count, type, label and text
filters, result counts, and empty and error states. Filters are reflected in the URL and retained by the Work breadcrumb
from detail pages. Selecting a module or session focuses its
heading, including on direct fragment loads. The skip link retains the entry
fragment while moving focus to the main reading region. Returning from an entry
to its collection focuses the collection heading and resets the reading position.

`src/pages/HomePage.tsx` labels search, topic, and sort controls. Search uses
the existing full-text Lunr index. Result counts and loading state use a polite
status region. Invalid queries, content loading errors, and unavailable search
are exposed rather than presented as empty success. Clear resets the library.
Series, pinned, topic and sort changes participate in browser history; typing updates the
current URL without adding a history entry for each character.

Home provides real links to the Library, Projects, author page and recent posts,
without chat controls. Reading Guide, About, Privacy and RSS appear in top sidebar
navigation; About links to the still-accessible Resume. Projects and Sessions
are visible sidebar headings; Library is the sole post-collection link.
Activating the Sessions heading or its Library row opens the Library.
The Library uses a semantic table with column headers and one Posts group. Topic
remains visible at laptop widths and appears under the post title on mobile; the
header is hidden when rows reflow to small-screen cards. Empty results do not
leave a table header without rows. Descriptions
are available in native Details disclosures. Publication dates move into the
name cell on narrow screens; full article names remain accessible even when
desktop styling truncates them.

Pin buttons expose their state through `aria-pressed`. Pins exist only in page
memory for this visit; no storage or server synchronization is implied.

Project Overviews use ordered lists and ordinary article links inside a native
Articles disclosure. Under Sessions, one clearly named Library link replaces
the long duplicate post tree. Different Project icon shapes and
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

The sidebar becomes a focus-contained mobile drawer below 768px. Escape,
the backdrop, the close control, and route selection close it; Escape and
backdrop dismissal restore focus to Menu. Filters wrap,
post dates move below names, and the fixed-surface/document strip scrolls
independently. The desktop sidebar hide/restore controls are named buttons.
Each desktop sidebar toggle moves focus to its counterpart.
Dark and light palettes provide readable text and focus indicators without
using color alone to indicate the current page; the theme icon and label name
the opposite theme. Home/Library, Projects, Sessions/Library, and the active
series all expose current state where relevant. Reduced-motion preferences
disable the small navigation transitions.

Supporting documents and article Markdown fill the workspace width, with no
character-width cap or centered narrow wrapper. Responsive padding, line height,
wrapping, responsive images and independently scrolling code preserve reflow.

The article canvas has a compact sticky actions header with functional Pin and
Print buttons; the article title appears only once in the reading content.
Print styles remove navigation, filters, topic
controls, audio and copy
buttons, release the reading area's scroll constraints, and select light
syntax colors. Verify representative long articles, tables, images and code
blocks when changing reader styles.

Legacy ActivityBar, FileExplorer and SearchPanel components are no longer
mounted by the reader shell; they are not the live accessibility model.
