import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import { HomePage } from "./pages/HomePage";
import { StartPage } from "./pages/StartPage";
import { PostPage } from "./pages/PostPage";
import { SeriesPage } from "./pages/SeriesPage";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TipsPage } from "./pages/TipsPage";
import { ResumePage } from "./pages/ResumePage";
import { WorkPage } from "./pages/WorkPage";
import { SearchPage } from "./pages/SearchPage";
import { useCatalog } from "./hooks/useCatalog";
import { CatalogProvider } from "./components/CatalogProvider";
import { useTheme } from "./hooks/useTheme";
import { Icon, SeriesIcon } from "./components/Icon";
import { canvasKindForRoute, closeCanvas, displayPostTitle, projectForRoute, shouldRegisterCanvas, updateLibrary } from "./workspace";
import type { CanvasKind, DocumentLink } from "./workspace";
import "./App.css";

function ArchiveRedirect() {
  const { "*": archivePath } = useParams();
  const slug = (archivePath || "").split("/").filter(Boolean).pop() || "";
  return <Navigate to={`/posts/${slug}`} replace />;
}

function NotFoundPage({ title, path, onMeta }: {
  title: string;
  path: string;
  onMeta: (meta: { title: string; path: string; readingTime: number; canvas: "error" }) => void;
}) {
  const documentTitle = `${title} — ${path}`;
  useEffect(() => { onMeta({ title: documentTitle, path, readingTime: 0, canvas: "error" }); }, [documentTitle, path, onMeta]);
  return <div className="library-page not-found-page">
    <h1>{title}</h1>
    <p>We couldn’t find <code>{path}</code>.</p>
    <div><Link to="/library">Open the Library</Link><Link to="/">Go to Home</Link></div>
  </div>;
}

function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { posts, series, work, loading: catalogLoading, error: catalogError } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();
  const route = location.pathname.replace(/\/+$/, "") || "/";
  const mainRef = useRef<HTMLElement>(null);
  const searchRequested = useRef(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const hideSidebarRef = useRef<HTMLButtonElement>(null);
  const showSidebarRef = useRef<HTMLButtonElement>(null);
  const routeFocusRef = useRef(route);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [documents, setDocuments] = useState<DocumentLink[]>(() => route === "/library" ? [{ path: "/library", title: "Library", search: location.search }] : []);
  const [pinned, setPinned] = useState<Set<string>>(() => new Set());
  const project = projectForRoute(route, series);
  const togglePin = useCallback((slug: string) => {
    setPinned((previous) => {
      const next = new Set(previous);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  }, []);

  useEffect(() => {
    if (catalogLoading || catalogError) return;
    const knownRoute = route === "/" || ["/home", "/library", "/about", "/privacy", "/tips", "/resume", "/series", "/work", "/search"].includes(route)
      || (route.startsWith("/posts/") && posts.some((post) => route === `/posts/${post.slug}`))
      || (route.startsWith("/series/") && series.some((item) => route === `/series/${item.slug}`))
      || (route.startsWith("/work/") && work.some((item) => route === `/work/${item.slug}`))
      || route.startsWith("/archive/");
    if (!knownRoute) {
      const title = route.startsWith("/posts/") ? "Article not found"
        : route.startsWith("/series/") ? "Project not found" : "Page not found";
      document.head.querySelectorAll("[data-page-seo]").forEach((element) => {
        if (element.tagName !== "TITLE") element.remove();
      });
      const titleElement = document.head.querySelector("title") ?? document.head.appendChild(document.createElement("title"));
      if (titleElement) titleElement.textContent = `${title}: ${route} | Raphael Pothin - Developer Blog`;
      return;
    }
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const normalize = (path: string) => path.replace(/\/+$/, "") || "/";
    if (canonical && normalize(new URL(canonical.href).pathname) === normalize(location.pathname)) return;
    const controller = new AbortController();
    const metadataPath = normalize(location.pathname) === "/" ? "/" : `${normalize(location.pathname)}/`;
    fetch(metadataPath, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load page metadata: ${response.status}`);
        return response.text();
      })
      .then((html) => {
        if (controller.signal.aborted) return;
        const page = new DOMParser().parseFromString(html, "text/html");
        const metadata = page.head.querySelectorAll("[data-page-seo]");
        if (!metadata.length) return;
        document.head.querySelectorAll("[data-page-seo]").forEach((element) => element.remove());
        metadata.forEach((element) => document.head.appendChild(document.importNode(element, true)));
      })
      .catch((error: unknown) => { if (!controller.signal.aborted) console.error(error); });
    return () => controller.abort();
  }, [catalogError, catalogLoading, location.pathname, posts, route, series, work]);

  useEffect(() => {
    if (routeFocusRef.current === route) return;
    routeFocusRef.current = route;
    const focusRoute = () => {
      if (routeFocusRef.current !== route) return;
      const searchInput = searchRequested.current ? document.getElementById("global-search") : null;
      (searchInput || mainRef.current)?.focus();
      searchRequested.current = false;
      mainRef.current?.scrollTo(0, 0);
    };
    if (menuOpen) {
      requestAnimationFrame(() => {
        if (routeFocusRef.current !== route) return;
        setMenuOpen(false);
        requestAnimationFrame(focusRoute);
      });
    } else focusRoute();
  }, [location.pathname, menuOpen, route]);

  useEffect(() => {
    if (!route.startsWith("/work/") || !location.hash || location.hash === "#main-content") return;
    const skip = document.querySelector<HTMLAnchorElement>('a[href="#main-content"]');
    function skipToMain(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      mainRef.current?.focus();
    }
    skip?.addEventListener("click", skipToMain);
    return () => skip?.removeEventListener("click", skipToMain);
  }, [location.hash, route]);

  const handleMeta = useCallback((meta: { title: string; path: string; readingTime: number; search?: string; canvas?: CanvasKind }) => {
    const canvas = meta.canvas ?? canvasKindForRoute(meta.path);
    if (canvas === "library") {
      setDocuments((previous) => updateLibrary(previous, meta.search || ""));
      return;
    }
    if (!shouldRegisterCanvas(canvas)) return;
    const path = meta.path.startsWith("/") ? meta.path : `/${meta.path}`;
    setDocuments((previous) => {
      const existing = previous.find((doc) => doc.path === path);
      if (existing?.title === meta.title) return previous;
      return existing
        ? previous.map((doc) => doc.path === path ? { path, title: meta.title } : doc)
        : [...previous, { path, title: meta.title }];
    });
  }, []);

  useEffect(() => {
    const active = documents.find((doc) => doc.path === route);
    if (!active) return;
    document.getElementById(`document-${encodeURIComponent(active.path)}`)?.closest(".document-link")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [documents, route]);

  useEffect(() => {
    if (!menuOpen) return;
    drawerCloseRef.current?.focus();
    function trapDrawerFocus(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        requestAnimationFrame(() => menuToggleRef.current?.focus());
        return;
      }
      if (event.key !== "Tab") return;
      const drawer = document.getElementById("reader-sidebar");
      const focusable = drawer?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])");
      if (!focusable?.length) {
        event.preventDefault();
        drawerCloseRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", trapDrawerFocus);
    return () => document.removeEventListener("keydown", trapDrawerFocus);
  }, [menuOpen]);

  function closeDocument(path: string) {
    const { remaining, next, destination } = closeCanvas(documents, path, project?.slug);
    setDocuments(remaining);
    if (route === path) navigate(destination);
    else requestAnimationFrame(() => {
      const target = next ? document.getElementById(`document-${encodeURIComponent(next.path)}`) : document.getElementById("surface-overview");
      (target || mainRef.current)?.focus();
    });
  }

  function openSearch() {
    setMenuOpen(false);
    if (route === "/search") document.getElementById("global-search")?.focus();
    else {
      searchRequested.current = true;
      navigate("/search");
    }
  }

  function closeMenu(restoreFocus = true) {
    setMenuOpen(false);
    if (restoreFocus) requestAnimationFrame(() => menuToggleRef.current?.focus());
  }

  function handleNavigationClick(event: ReactMouseEvent<HTMLElement>) {
    const anchor = (event.target as Element).closest("a");
    if (!anchor) return;
    if (anchor.target === "_blank") return;
    const targetPath = new URL(anchor.href, window.location.href).pathname.replace(/\/+$/, "") || "/";
    setMenuOpen(false);
    if (targetPath === route) requestAnimationFrame(() => menuToggleRef.current?.focus());
  }

  function toggleMenu() {
    if (menuOpen) closeMenu();
    else setMenuOpen(true);
  }

  return (
    <div className="reader-shell">
      <header className="mobile-header" inert={menuOpen}>
        <Link to="/">Raphael Pothin</Link>
        <button ref={menuToggleRef} type="button" aria-expanded={menuOpen} aria-controls="reader-sidebar" onClick={toggleMenu}>{menuOpen ? "Close menu" : "Menu"}</button>
      </header>
      {menuOpen && <button className="drawer-backdrop" type="button" aria-label="Close navigation" onClick={() => closeMenu()} />}
      <aside id="reader-sidebar" role={menuOpen ? "dialog" : "complementary"} aria-label="Site navigation" aria-modal={menuOpen || undefined} aria-labelledby={menuOpen ? "drawer-title" : undefined} className={`reader-sidebar ${menuOpen ? "is-open" : ""} ${sidebarVisible ? "" : "is-collapsed"}`}>
        <div className="mobile-drawer-header"><strong id="drawer-title">Navigation</strong><button ref={drawerCloseRef} className="icon-button" type="button" aria-label="Close navigation" onClick={() => closeMenu()}><Icon name="close" /></button></div>
        <div className="sidebar-utilities">
          <button ref={hideSidebarRef} className="icon-button" type="button" aria-label="Hide sidebar" onClick={() => { setSidebarVisible(false); requestAnimationFrame(() => showSidebarRef.current?.focus()); }}><Icon name="panel" /></button>
          <button className="icon-button" type="button" aria-label="Search the whole site" onClick={openSearch}><Icon name="search" /></button>
        </div>
        <div className="sidebar-scroll">
          <nav className="primary-navigation" aria-label="Main navigation" onClick={handleNavigationClick}>
            <NavLink to="/" end><Icon name="home" /> Home</NavLink>
            <NavLink to="/search"><Icon name="search" /> Search</NavLink>
            <NavLink to="/work"><Icon name="project" /> Work</NavLink>
            <NavLink to="/tips"><Icon name="info" /> Reading guide</NavLink>
            <NavLink to="/about"><Icon name="person" /> About</NavLink>
            <NavLink to="/privacy"><Icon name="shield" /> Privacy</NavLink>
            <a href="/rss.xml" target="_blank" rel="noopener noreferrer"><Icon name="rss" /> RSS<span className="sr-only"> (opens in new tab)</span></a>
          </nav>
          <h2 className="sidebar-label"><Link to="/series" aria-current={route.startsWith("/series") ? "page" : undefined} onClick={handleNavigationClick}>Projects</Link></h2>
          <nav aria-label="Projects" onClick={handleNavigationClick}>
            {series.map((item) => <Link key={item.slug} to={`/series/${item.slug}`} aria-current={project?.slug === item.slug ? "true" : undefined} className={project?.slug === item.slug ? "selected-project" : ""}><SeriesIcon slug={item.slug} /><span>{item.title}</span></Link>)}
          </nav>
          <h2 className="sidebar-label">Pinned <span>This visit</span></h2>
          <nav aria-label="Pinned posts" onClick={handleNavigationClick}>
            {posts.filter((post) => pinned.has(post.slug)).map((post) => {
              const postProject = series.find((item) => item.posts.includes(post.slug));
              return <NavLink key={post.slug} to={`/posts/${post.slug}`}><Icon name="pin" /><span>{displayPostTitle(post.title, postProject)}</span></NavLink>;
            })}
          </nav>
          {pinned.size === 0 && <p className="sidebar-empty">Pin a post to keep it here.</p>}
          <h2 className="sidebar-label"><Link to="/library" aria-current={route === "/library" ? "page" : undefined} onClick={handleNavigationClick}>Sessions</Link></h2>
          <nav aria-label="Sessions" onClick={handleNavigationClick}>
            <Link className="library-entry" to="/library" aria-current={route === "/library" ? "page" : undefined}>
              <Icon name="book" /><span>Library</span><small>{posts.length} posts</small>
            </Link>
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="workspace-identity">
            <Link to="/about"><img src="/github-avatar.png" alt="" width="28" height="28" /><span>Raphael Pothin<small>Independent developer blog</small></span></Link>
            <button type="button" className="icon-button" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} onClick={toggleTheme}><Icon name={theme === "dark" ? "sun" : "moon"} /></button>
          </div>
        </div>
      </aside>
      <div className="reader-workspace" inert={menuOpen}>
        <div className="workspace-tabs">
          {!sidebarVisible && <button ref={showSidebarRef} className="icon-button show-sidebar" type="button" aria-label="Show sidebar" onClick={() => { setSidebarVisible(true); requestAnimationFrame(() => hideSidebarRef.current?.focus()); }}><Icon name="panel" /></button>}
          {project && <nav className="surface-nav" aria-label="Workspace surfaces">
            <Link id="surface-overview" to={`/series/${project.slug}`} aria-current={route === `/series/${project.slug}` ? "page" : undefined}><Icon name="overview" />Overview</Link>
          </nav>}
          {documents.length > 0 && <nav className="document-nav" aria-label="Open reading documents">
          {documents.map((doc) => <div className={`document-link ${doc.path === route ? "is-current" : ""}`} key={doc.path}>
            <Link id={`document-${encodeURIComponent(doc.path)}`} to={`${doc.path}${doc.search || ""}`} title={doc.title} aria-current={doc.path === route ? "page" : undefined}><Icon name={doc.path === "/library" ? "book" : "file"} /><span>{doc.title}</span></Link>
            <button type="button" className="icon-button" onClick={() => closeDocument(doc.path)} aria-label={`Close ${doc.title}`}><Icon name="close" /></button>
          </div>)}
          </nav>}
        </div>
        <main id="main-content" ref={mainRef} tabIndex={-1} className="reader-content">
          <Routes>
            <Route path="/" element={<StartPage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/library" element={<HomePage onMeta={handleMeta} pinned={pinned} onTogglePin={togglePin} />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/work" element={<WorkPage onMeta={handleMeta} />} />
            <Route path="/work/:slug" element={<WorkPage onMeta={handleMeta} />} />
            <Route path="/series" element={<SeriesPage onMeta={handleMeta} />} />
            <Route path="/series/:slug" element={<SeriesPage onMeta={handleMeta} />} />
            <Route path="/posts/:slug" element={<PostPage onMeta={handleMeta} scrollContainerRef={mainRef} pinned={pinned} onTogglePin={togglePin} />} />
            <Route path="/about" element={<AboutPage onMeta={handleMeta} />} />
            <Route path="/privacy" element={<PrivacyPage onMeta={handleMeta} />} />
            <Route path="/tips" element={<TipsPage onMeta={handleMeta} />} />
            <Route path="/resume" element={<ResumePage onMeta={handleMeta} />} />
            <Route path="/archive/*" element={<ArchiveRedirect />} />
            <Route path="*" element={<NotFoundPage title="Page not found" path={route} onMeta={handleMeta} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><CatalogProvider><AppLayout /></CatalogProvider></BrowserRouter>;
}
