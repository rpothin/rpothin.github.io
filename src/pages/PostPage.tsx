import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Link, useParams } from "react-router";
import { AudioPlayer } from "../components/AudioPlayer";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { useCatalog } from "../hooks/useCatalog";
import { REPOSITORY_DISCUSSIONS_URL } from "../config";
import { Icon } from "../components/Icon";
import { displayPostTitle } from "../workspace";

interface PostPageProps {
  onMeta: (meta: { title: string; path: string; readingTime: number; canvas?: "article" | "error" }) => void;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  pinned: ReadonlySet<string>;
  onTogglePin: (slug: string) => void;
}

export function PostPage({ onMeta, scrollContainerRef, pinned, onTogglePin }: PostPageProps) {
  const { slug = "" } = useParams();
  const { posts, series, loading, error: catalogError } = useCatalog();
  const post = posts.find((entry) => entry.slug === slug);
  const [content, setContent] = useState({ slug: "", html: "", error: "" });
  const scrollPositions = useRef(new Map<string, number>());
  const html = content.slug === slug ? content.html : "";
  const readingTime = Math.max(1, Math.round(html.replace(/<[^>]*>/g, " ").split(/\s+/).length / 200));

  useEffect(() => {
    if (!post) return;
    const controller = new AbortController();
    fetch(`/content/posts/${post.slug}.html`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Article request failed: ${response.status}`);
        return response.text();
      })
      .then((html) => setContent({ slug: post.slug, html, error: "" }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error);
          setContent({ slug: post.slug, html: "", error: "Unable to load this article. Please reload to try again." });
        }
      });
    return () => controller.abort();
  }, [post]);

  useEffect(() => {
    if (loading || catalogError) return;
    if (!post) {
      onMeta({ title: `Article not found — ${slug}`, path: `/posts/${slug}`, readingTime: 0, canvas: "error" });
      return;
    }
    const project = series.find((item) => item.posts.includes(post.slug));
    onMeta({ title: displayPostTitle(post.title, project), path: `/posts/${post.slug}`, readingTime, canvas: "article" });
  }, [post, series, slug, readingTime, loading, catalogError, onMeta]);

  useEffect(() => {
    const container = scrollContainerRef?.current;
    if (html) container?.scrollTo(0, scrollPositions.current.get(slug) || 0);
  }, [html, slug, scrollContainerRef]);

  useEffect(() => {
    const container = scrollContainerRef?.current;
    const positions = scrollPositions.current;
    return () => { if (container) positions.set(slug, container.scrollTop); };
  }, [slug, scrollContainerRef]);

  const error = catalogError || (content.slug === slug ? content.error : "");
  if (error) return <div className="library-page" role="alert">{error}</div>;
  if (!loading && !post) return <div className="library-page not-found-page"><h1>Article not found</h1><p>No published article exists at <code>/posts/{slug}</code>.</p><div><Link to="/library">Open the Library</Link><Link to="/">Go to Home</Link></div></div>;
  if (!post || !html) return <div className="library-page" role="status">Loading article…</div>;
  const memberships = series.filter((item) => item.posts.includes(post.slug));
  const title = displayPostTitle(post.title, memberships[0]);
  const processedHtml = html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, "");

  return (
    <div className="markdown-canvas">
      <header className="canvas-header" aria-label="Article actions. The article is read-only."><Icon name="file" />
        <button type="button" className={`icon-button ${pinned.has(post.slug) ? "is-pinned" : ""}`} aria-label={`${pinned.has(post.slug) ? "Unpin" : "Pin"} ${title}`} aria-pressed={pinned.has(post.slug)} onClick={() => onTogglePin(post.slug)}><Icon name="pin" /></button>
        <button type="button" className="icon-button" aria-label="Print article" onClick={() => window.print()}><Icon name="print" /></button>
      </header>
      <article className="canvas-body">
      <header className="post-header">
        <h1>{title}</h1>
        <div className="post-details">
          <time dateTime={post.date}>{new Date(`${post.date}T12:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</time>
          <span>{readingTime} min read</span>
        </div>
        <div className="post-topics">{post.tags.filter((tag) => !tag.startsWith("series-")).map((tag) => <Link key={tag} to={`/library?tag=${encodeURIComponent(tag)}`}>{tag.replaceAll("-", " ")}</Link>)}</div>
        {memberships.map((item) => {
          const index = item.posts.indexOf(post.slug);
          return <nav className="post-series" key={item.slug} aria-label={`${item.title} reading order`}>
            <Link to={`/series/${item.slug}`}>{item.title} · Article {index + 1} of {item.posts.length}</Link>
            <div>{index > 0 && <Link to={`/posts/${item.posts[index - 1]}`}>← Previous article</Link>}{" "}{index < item.posts.length - 1 && <Link to={`/posts/${item.posts[index + 1]}`}>Next article →</Link>}</div>
          </nav>;
        })}
        {post.originalUrl && post.originalPlatform && <p className="post-provenance">Originally published on <a href={post.originalUrl} target="_blank" rel="noopener noreferrer">{post.originalPlatform} (opens in new tab)</a> · Preserved as part of my writing history</p>}
      </header>
      {post.audioUrl && <AudioPlayer key={post.audioUrl} src={post.audioUrl} title={title} />}
      <MarkdownRenderer html={processedHtml} />
      <section aria-labelledby="post-discussions-heading" className="mt-10 rounded-md p-5" style={{ background: "var(--vscode-sideBar-background)", border: "1px solid var(--reader-border)" }}>
        <h2 id="post-discussions-heading" className="text-base font-semibold mb-2">Questions, comments, or feedback?</h2>
        <p className="text-sm mb-4" style={{ color: "var(--reader-muted)" }}>If this post sparked an idea or a question, join the conversation in the repository discussions.</p>
        <a href={REPOSITORY_DISCUSSIONS_URL} target="_blank" rel="noopener noreferrer" style={{ color: "var(--reader-accent)" }}>Visit GitHub Discussions (opens in new tab)</a>
      </section>
      </article>
    </div>
  );
}
