import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import { HomePage } from "./pages/HomePage";
import { StartPage } from "./pages/StartPage";
import { PostPage } from "./pages/PostPage";
import { SeriesPage } from "./pages/SeriesPage";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TipsPage } from "./pages/TipsPage";
import { ResumePage } from "./pages/ResumePage";
import { useCatalog } from "./hooks/useCatalog";
import { CatalogProvider } from "./components/CatalogProvider";
import { useTheme } from "./hooks/useTheme";
import { Icon, SeriesIcon } from "./components/Icon";
import { closeCanvas, projectForRoute, updateLibrary } from "./workspace";
import type { DocumentLink } from "./workspace";
import "./App.css";

function ArchiveRedirect() {
  const { "*": archivePath } = useParams();
  const slug = (archivePath || "").split("/").filter(Boolean).pop() || "";
  return <Navigate to={`/posts/${slug}`} replace />;
}

function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { posts, series } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();
  const route = location.pathname.replace(/\/+$/, "") || "/";
  const mainRef = useRef<HTMLElement>(null);
  const searchRequested = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [postsExpanded, setPostsExpanded] = useState(true);
  const [documents, setDocuments] = useState<DocumentLink[]>(() => location.pathname.replace(/\/+$/, "") === "" ? [{ path: "/", title: "Library", search: location.search }] : []);
  const [selectedProject, setSelectedProject] = useState<string | undefined>(() => /^\/series\/([^/]+)$/.exec(route)?.[1]);
  const [previousRoute, setPreviousRoute] = useState(route);
  const [pinned, setPinned] = useState<Set<string>>(() => new Set());
  let projectSlug = selectedProject;
  if (route !== previousRoute) {
    projectSlug = /^\/series\/([^/]+)$/.exec(route)?.[1]
      || (projectForRoute(route, series, selectedProject) ? selectedProject : undefined);
    setPreviousRoute(route);
    setSelectedProject(projectSlug);
  }
  const project = projectForRoute(route, series, projectSlug);
  const togglePin = useCallback((slug: string) => {
    setPinned((previous) => {
      const next = new Set(previous);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  }, []);

  useEffect(() => {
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
  }, [location.pathname]);

  useEffect(() => {
    const searchInput = searchRequested.current ? document.getElementById("post-search") : null;
    (searchInput || mainRef.current)?.focus();
    searchRequested.current = false;
    mainRef.current?.scrollTo(0, 0);
  }, [location.pathname]);

  const handleMeta = useCallback((meta: { title: string; path: string; readingTime: number; search?: string }) => {
    if (!meta.path) {
      setDocuments((previous) => updateLibrary(previous, meta.search || ""));
      return;
    }
    if (meta.path === "series" || meta.path.startsWith("series/")) return;
    const path = meta.path ? `/${meta.path}` : "/";
    setDocuments((previous) => {
      const existing = previous.find((doc) => doc.path === path);
      if (existing?.title === meta.title) return previous;
      return existing
        ? previous.map((doc) => doc.path === path ? { path, title: meta.title } : doc)
        : [...previous, { path, title: meta.title }];
    });
  }, []);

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
    if (route === "/") document.getElementById("post-search")?.focus();
    else {
      searchRequested.current = true;
      navigate("/");
    }
  }

  return (
    <div className="reader-shell">
      <header className="mobile-header">
        <Link to="/home">Raphael Pothin</Link>
        <button type="button" aria-expanded={menuOpen} aria-controls="reader-sidebar" onClick={() => setMenuOpen(!menuOpen)}>Menu</button>
      </header>
      <aside id="reader-sidebar" className={`reader-sidebar ${menuOpen ? "is-open" : ""} ${sidebarVisible ? "" : "is-collapsed"}`}>
        <div className="sidebar-utilities">
          <button className="icon-button" type="button" aria-label="Hide sidebar" onClick={() => setSidebarVisible(false)}><Icon name="panel" /></button>
          <button className="icon-button" type="button" aria-label="Search posts" onClick={openSearch}><Icon name="search" /></button>
        </div>
        <div className="sidebar-scroll">
          <nav className="primary-navigation" aria-label="Main navigation" onClick={() => setMenuOpen(false)}>
            <NavLink to="/home"><Icon name="home" /> Home</NavLink>
            <NavLink to="/tips"><Icon name="info" /> Reading guide</NavLink>
            <NavLink to="/about"><Icon name="person" /> About</NavLink>
            <NavLink to="/privacy"><Icon name="shield" /> Privacy</NavLink>
            <a href="/rss.xml" target="_blank" rel="noopener noreferrer"><Icon name="rss" /> RSS<span className="sr-only"> (opens in new tab)</span></a>
          </nav>
          <h2 className="sidebar-label"><Link to="/series" onClick={() => setMenuOpen(false)}>Projects</Link><span>Series</span></h2>
          <nav aria-label="Projects" onClick={() => setMenuOpen(false)}>
            {series.map((item) => <Link key={item.slug} to={`/series/${item.slug}`} aria-current={project?.slug === item.slug ? "true" : undefined} className={project?.slug === item.slug ? "selected-project" : ""}><SeriesIcon slug={item.slug} /><span>{item.title}</span></Link>)}
          </nav>
          <h2 className="sidebar-label">Pinned <span>This visit</span></h2>
          <nav aria-label="Pinned posts" onClick={() => setMenuOpen(false)}>
            {posts.filter((post) => pinned.has(post.slug)).map((post) => <NavLink key={post.slug} to={`/posts/${post.slug}`}><Icon name="pin" /><span>{post.title}</span></NavLink>)}
          </nav>
          {pinned.size === 0 && <p className="sidebar-empty">Pin a post to keep it here.</p>}
          <h2 className="sidebar-label"><Link to="/" onClick={() => setMenuOpen(false)}>Sessions</Link></h2>
          <nav aria-label="Post collections" onClick={(event) => { if (event.target instanceof Element && event.target.closest("a")) setMenuOpen(false); }}>
            <div className="sidebar-group">
              <div className="collection-row">
                <button type="button" className="icon-button" aria-label={`${postsExpanded ? "Collapse" : "Expand"} Posts collection`} aria-expanded={postsExpanded} aria-controls="sidebar-posts" onClick={() => setPostsExpanded(!postsExpanded)}><Icon name="chevron" className={postsExpanded ? "is-expanded" : ""} /></button>
                <NavLink to="/" end><Icon name="folder" className="series-symbol" /><span>Posts</span><small>{posts.length}</small></NavLink>
              </div>
              <div id="sidebar-posts" hidden={!postsExpanded}>
                {posts.map((post) => <NavLink key={post.slug} to={`/posts/${post.slug}`} title={post.title}><Icon name="file" /><span>{post.title}</span></NavLink>)}
              </div>
            </div>
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="workspace-identity">
            <Link to="/about"><img src="/github-avatar.png" alt="" width="28" height="28" /><span>Raphael Pothin<small>Independent developer blog</small></span></Link>
            <button type="button" className="icon-button" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} onClick={toggleTheme}><Icon name="sun" /></button>
          </div>
        </div>
      </aside>
      <div className="reader-workspace">
        <div className="workspace-tabs">
          {!sidebarVisible && <button className="icon-button show-sidebar" type="button" aria-label="Show sidebar" onClick={() => setSidebarVisible(true)}><Icon name="panel" /></button>}
          {project && <nav className="surface-nav" aria-label="Workspace surfaces">
            <Link id="surface-overview" to={`/series/${project.slug}`} aria-current={route === `/series/${project.slug}` ? "page" : undefined}><Icon name="overview" />Overview</Link>
          </nav>}
          {documents.length > 0 && <nav className="document-nav" aria-label="Open documents for this visit">
          {documents.map((doc) => <div className={`document-link ${doc.path === route ? "is-current" : ""}`} key={doc.path}>
            <Link id={`document-${encodeURIComponent(doc.path)}`} to={`${doc.path}${doc.search || ""}`} title={doc.title} aria-current={doc.path === route ? "page" : undefined}><Icon name={doc.path === "/" ? "book" : "file"} /><span>{doc.title}</span></Link>
            <button type="button" className="icon-button" onClick={() => closeDocument(doc.path)} aria-label={`Close ${doc.title}`}><Icon name="close" /></button>
          </div>)}
          </nav>}
        </div>
        <main id="main-content" ref={mainRef} tabIndex={-1} className="reader-content">
          <Routes>
            <Route path="/home" element={<StartPage />} />
            <Route path="/" element={<HomePage onMeta={handleMeta} pinned={pinned} onTogglePin={togglePin} />} />
            <Route path="/series" element={<SeriesPage onMeta={handleMeta} />} />
            <Route path="/series/:slug" element={<SeriesPage onMeta={handleMeta} />} />
            <Route path="/posts/:slug" element={<PostPage onMeta={handleMeta} scrollContainerRef={mainRef} pinned={pinned} onTogglePin={togglePin} />} />
            <Route path="/about" element={<AboutPage onMeta={handleMeta} />} />
            <Route path="/privacy" element={<PrivacyPage onMeta={handleMeta} />} />
            <Route path="/tips" element={<TipsPage onMeta={handleMeta} />} />
            <Route path="/resume" element={<ResumePage onMeta={handleMeta} />} />
            <Route path="/archive/*" element={<ArchiveRedirect />} />
            <Route path="*" element={<div className="library-page"><h1>Page not found</h1><Link to="/">Browse articles</Link></div>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><CatalogProvider><AppLayout /></CatalogProvider></BrowserRouter>;
}
