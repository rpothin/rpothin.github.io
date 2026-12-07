import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import { HomePage } from "./pages/HomePage";
import { PostPage } from "./pages/PostPage";
import { SeriesPage } from "./pages/SeriesPage";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TipsPage } from "./pages/TipsPage";
import { ResumePage } from "./pages/ResumePage";
import { useCatalog } from "./hooks/useCatalog";
import { CatalogProvider } from "./components/CatalogProvider";
import { useTheme } from "./hooks/useTheme";
import "./App.css";

interface DocumentLink { path: string; title: string }
const LIBRARY: DocumentLink = { path: "/", title: "Articles" };

function ArchiveRedirect() {
  const { "*": archivePath } = useParams();
  const slug = (archivePath || "").split("/").filter(Boolean).pop() || "";
  return <Navigate to={`/posts/${slug}`} replace />;
}

function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { series } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [documents, setDocuments] = useState<DocumentLink[]>([LIBRARY]);
  const route = location.pathname.replace(/\/+$/, "") || "/";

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
    mainRef.current?.focus();
    mainRef.current?.scrollTo(0, 0);
  }, [location.pathname]);

  const handleMeta = useCallback((meta: { title: string; path: string; readingTime: number }) => {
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
    const index = documents.findIndex((doc) => doc.path === path);
    const remaining = documents.filter((doc) => doc.path !== path);
    const next = remaining[Math.min(index, remaining.length - 1)] || LIBRARY;
    setDocuments(remaining.length ? remaining : [LIBRARY]);
    if (route === path) navigate(next.path);
    else requestAnimationFrame(() => document.getElementById(`document-${encodeURIComponent(next.path)}`)?.focus());
  }

  return (
    <div className="reader-shell">
      <header className="mobile-header">
        <Link to="/">Raphael Pothin</Link>
        <button type="button" aria-expanded={menuOpen} aria-controls="reader-sidebar" onClick={() => setMenuOpen(!menuOpen)}>Menu</button>
      </header>
      <aside id="reader-sidebar" className={`reader-sidebar ${menuOpen ? "is-open" : ""}`}>
        <Link to="/" className="reader-brand" onClick={() => setMenuOpen(false)}>
          <img src="/github-avatar.png" alt="" width="36" height="36" />
          <span>Raphael Pothin<small>Developer blog</small></span>
        </Link>
        <nav aria-label="Main navigation" onClick={() => setMenuOpen(false)}>
          <NavLink to="/" end><span aria-hidden="true">▤</span> Articles</NavLink>
          <NavLink to="/series" end><span aria-hidden="true">▧</span> Series</NavLink>
          <NavLink to="/about"><span aria-hidden="true">○</span> About</NavLink>
        </nav>
        <h2 className="sidebar-label">Explore a series</h2>
        <nav aria-label="Series" onClick={() => setMenuOpen(false)}>
          {series.map((item) => <NavLink key={item.slug} to={`/series/${item.slug}`}><span className="series-symbol" aria-hidden="true">▧</span>{item.title}</NavLink>)}
        </nav>
        <div className="sidebar-footer">
          <p>Notes from building, learning<br />and working in software.</p>
          <nav aria-label="More" onClick={() => setMenuOpen(false)}>
            <NavLink to="/resume">Resume</NavLink>
            <NavLink to="/tips">Reading guide</NavLink>
            <NavLink to="/privacy">Privacy</NavLink>
            <a href="/rss.xml">RSS feed</a>
          </nav>
          <button type="button" className="theme-toggle" onClick={toggleTheme}>Switch to {theme === "dark" ? "light" : "dark"} theme</button>
        </div>
      </aside>
      <div className="reader-workspace">
        <nav className="document-nav" aria-label="Open documents for this visit">
          {documents.map((doc) => <div className={`document-link ${doc.path === route ? "is-current" : ""}`} key={doc.path}>
            <Link id={`document-${encodeURIComponent(doc.path)}`} to={doc.path} aria-current={doc.path === route ? "page" : undefined}>{doc.title}</Link>
            <button type="button" onClick={() => closeDocument(doc.path)} aria-label={`Close ${doc.title}`}>×</button>
          </div>)}
        </nav>
        <main id="main-content" ref={mainRef} tabIndex={-1} className="reader-content">
          <Routes>
            <Route path="/" element={<HomePage onMeta={handleMeta} />} />
            <Route path="/series" element={<SeriesPage onMeta={handleMeta} />} />
            <Route path="/series/:slug" element={<SeriesPage onMeta={handleMeta} />} />
            <Route path="/posts/:slug" element={<PostPage onMeta={handleMeta} scrollContainerRef={mainRef} />} />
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
