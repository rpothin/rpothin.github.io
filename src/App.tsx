import { useState, useCallback, useEffect, useRef } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  useParams,
} from "react-router";
import { ActivityBar } from "./components/ActivityBar";
import { Sidebar } from "./components/Sidebar";
import { TabBar } from "./components/TabBar";
import type { Tab } from "./components/TabBar";
import { StatusBar } from "./components/StatusBar";
import { HomePage } from "./pages/HomePage";
import { PostPage } from "./pages/PostPage";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TipsPage } from "./pages/TipsPage";
import { ResumePage } from "./pages/ResumePage";
import { useTheme } from "./hooks/useTheme";

interface PageMeta {
  title: string;
  path: string;
  readingTime: number;
}

// Mobile breakpoint: screens narrower than this are considered mobile
const MOBILE_BREAKPOINT_PX = 768;

// localStorage keys for persisting sidebar visibility preference
const STORAGE_KEY_MOBILE = "vscode-sidebar-visible-mobile";
const STORAGE_KEY_DESKTOP = "vscode-sidebar-visible-desktop";

const WELCOME_TAB: Tab = {
  id: "welcome",
  title: "Welcome",
  path: "/",
};

function routeToTabId(pathname: string): string {
  if (pathname === "/about") return "about";
  if (pathname === "/privacy") return "privacy";
  if (pathname === "/tips") return "tips";
  if (pathname === "/resume") return "resume";
  if (pathname.startsWith("/posts/"))
    return `posts/${pathname.replace("/posts/", "")}`;
  return "welcome";
}

/** Redirect /archive/<slug> to /posts/<slug> */
function ArchiveRedirect() {
  const { "*": archivePath } = useParams<{ "*": string }>();
  // archivePath may be "slug" or "series-folder/slug" (legacy URLs); always use the last segment
  const slug = (archivePath || "").split("/").filter(Boolean).pop() || "";
  return <Navigate to={`/posts/${slug}`} replace />;
}

function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const mainRef = useRef<HTMLElement>(null);
  const [sidebarView, setSidebarView] = useState<"explorer" | "search">(
    "explorer",
  );
  const [pendingSearchQuery, setPendingSearchQuery] = useState("");
  // Initialize sidebar visibility based on responsive logic (see useEffect below)
  const [sidebarVisible, setSidebarVisible] = useState(() => {
    // Guard against SSR
    if (typeof window === "undefined") return true;

    const isMobile = window.innerWidth < MOBILE_BREAKPOINT_PX;
    const storageKey = isMobile ? STORAGE_KEY_MOBILE : STORAGE_KEY_DESKTOP;
    const stored = localStorage.getItem(storageKey);

    // If we have a stored preference for this layout, use it
    if (stored !== null) {
      return stored === "true";
    }

    // Default: hidden on mobile, visible on desktop
    return !isMobile;
  });
  const [pageMeta, setPageMeta] = useState<PageMeta>({
    title: "Welcome",
    path: "",
    readingTime: 0,
  });
  const [tabs, setTabs] = useState<Tab[]>([WELCOME_TAB]);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const currentCanonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const normalizePath = (value: string) => value.replace(/\/+$/, "") || "/";
    if (currentCanonical && normalizePath(new URL(currentCanonical.href).pathname) === normalizePath(location.pathname)) {
      return;
    }

    const controller = new AbortController();
    fetch(location.pathname, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load page metadata: ${response.status}`);
        return response.text();
      })
      .then((html) => {
        const page = new DOMParser().parseFromString(html, "text/html");
        const metadata = page.head.querySelectorAll("[data-page-seo]");
        if (!metadata.length) return;
        document.head.querySelectorAll("[data-page-seo]").forEach((element) => element.remove());
        metadata.forEach((element) => document.head.appendChild(document.importNode(element, true)));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error);
      });
    return () => controller.abort();
  }, [location.pathname]);

  // Handle responsive sidebar behavior on viewport resize/orientation change
  useEffect(() => {
    // Guard against SSR
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia(
      `(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`,
    );

    const handleResize = (e: MediaQueryListEvent | MediaQueryList) => {
      const isMobile = e.matches;

      if (isMobile) {
        // Transitioning to mobile: auto-close sidebar for better UX
        setSidebarVisible(false);
      } else {
        // Transitioning to desktop: restore user preference or default to visible
        const stored = localStorage.getItem(STORAGE_KEY_DESKTOP);
        setSidebarVisible(stored !== null ? stored === "true" : true);
      }
    };

    // Run on mount to sync with current viewport state in case it changed between
    // initialization and mount (e.g., if window was resized during React hydration)
    handleResize(mediaQuery);

    // Subscribe to changes
    mediaQuery.addEventListener("change", handleResize);
    return () => mediaQuery.removeEventListener("change", handleResize);
  }, []);

  // Persist sidebar visibility to localStorage when it changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Use matchMedia to determine layout consistently with the resize handler
    const isMobile = window.matchMedia(
      `(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`,
    ).matches;
    const storageKey = isMobile ? STORAGE_KEY_MOBILE : STORAGE_KEY_DESKTOP;
    localStorage.setItem(storageKey, String(sidebarVisible));
  }, [sidebarVisible]);

  const routePath = location.pathname.replace(/\/+$/, "") || "/";
  const activeTabId = routeToTabId(routePath);

  // Move focus to main content on route change for screen-reader users
  useEffect(() => {
    mainRef.current?.focus();
  }, [location.pathname]);

  const currentPath =
    routePath === "/about"
      ? "about"
      : routePath === "/privacy"
        ? "privacy"
        : routePath === "/tips"
          ? "tips"
          : routePath === "/resume"
            ? "resume"
            : routePath.startsWith("/posts/")
              ? `posts/${routePath.replace("/posts/", "")}`
              : "";

  const handleMeta = useCallback((meta: PageMeta) => {
    setPageMeta(meta);
    // Update or create tab for this page
    const tabId = meta.path ? meta.path : "welcome";
    const route = meta.path
      ? meta.path === "about"
        ? "/about"
        : `/${meta.path}`
      : "/";

    setTabs((prev) => {
      const existing = prev.find((t) => t.id === tabId);
      if (existing) {
        // Update title if changed
        if (existing.title !== meta.title) {
          return prev.map((t) =>
            t.id === tabId ? { ...t, title: meta.title } : t,
          );
        }
        return prev;
      }
      return [...prev, { id: tabId, title: meta.title, path: route }];
    });
  }, []);

  const handleSelectTab = useCallback(
    (tabId: string) => {
      const tab = tabs.find((t) => t.id === tabId);
      if (tab) {
        navigate(tab.path);
      }
    },
    [tabs, navigate],
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const newTabs = prev.filter((t) => t.id !== tabId);
        if (newTabs.length === 0) {
          // No tabs left — go back to Welcome
          navigate("/");
          return [WELCOME_TAB];
        }
        // If closing the active tab, switch to adjacent
        if (tabId === activeTabId) {
          const closedIndex = prev.findIndex((t) => t.id === tabId);
          const nextTab = newTabs[Math.min(closedIndex, newTabs.length - 1)];
          navigate(nextTab.path);
        }
        return newTabs;
      });
    },
    [activeTabId, navigate],
  );

  const handleCloseOtherTabs = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const kept = prev.filter((t) => t.id === tabId);
        if (kept.length > 0) {
          navigate(kept[0].path);
          return kept;
        }
        navigate("/");
        return [WELCOME_TAB];
      });
    },
    [navigate],
  );

  const handleCloseAllTabs = useCallback(() => {
    setTabs([WELCOME_TAB]);
    navigate("/");
  }, [navigate]);

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ backgroundColor: "var(--vscode-editor-background)" }}
    >
      <ActivityBar
        activeView={sidebarView}
        onViewChange={setSidebarView}
        onAbout={() => navigate("/about")}
        onPrivacy={() => navigate("/privacy")}
        onTips={() => navigate("/tips")}
        theme={theme}
        onToggleTheme={toggleTheme}
        sidebarVisible={sidebarVisible}
        onToggleSidebar={() => setSidebarVisible((v) => !v)}
      />
      <Sidebar
        activeView={sidebarView}
        visible={sidebarVisible}
        currentPath={currentPath}
        pendingSearchQuery={pendingSearchQuery}
        onSearchQueryConsumed={() => setPendingSearchQuery("")}
      />
      <div className="flex flex-col flex-1 min-w-0">
        <TabBar
          tabs={tabs}
          activeTabId={activeTabId}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onCloseOtherTabs={handleCloseOtherTabs}
          onCloseAllTabs={handleCloseAllTabs}
        />
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 overflow-y-auto"
          style={{ outline: "none" }}
        >
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  onMeta={handleMeta}
                  onSearchTopic={(tag) => {
                    setPendingSearchQuery(tag);
                    setSidebarView("search");
                    if (!sidebarVisible) setSidebarVisible(true);
                  }}
                />
              }
            />
            <Route path="/about" element={<AboutPage onMeta={handleMeta} />} />
            <Route
              path="/privacy"
              element={<PrivacyPage onMeta={handleMeta} />}
            />
            <Route path="/tips" element={<TipsPage onMeta={handleMeta} />} />
            <Route
              path="/resume"
              element={<ResumePage onMeta={handleMeta} />}
            />
            <Route
              path="/posts/:slug"
              element={
                <PostPage onMeta={handleMeta} scrollContainerRef={mainRef} />
              }
            />
            <Route path="/archive/*" element={<ArchiveRedirect />} />
          </Routes>
        </main>
        <StatusBar
          filePath={pageMeta.path}
          readingTime={pageMeta.readingTime || undefined}
        />
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
