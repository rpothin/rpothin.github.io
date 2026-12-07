import { useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { useCatalog } from "../hooks/useCatalog";
import { useSearch } from "../hooks/useSearch";

interface HomePageProps {
  onMeta: (meta: { title: string; path: string; readingTime: number }) => void;
}

export function HomePage({ onMeta }: HomePageProps) {
  const { posts, series, loading, error } = useCatalog();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const { results, isLoading, error: searchError } = useSearch(query);
  const tag = params.get("tag") || "";
  const order = params.get("sort") || "newest";
  useEffect(() => { onMeta({ title: "Articles", path: "", readingTime: 0 }); }, [onMeta]);
  const matching = new Set(results.map((result) => result.ref));
  const visible = posts.filter((post) => (!tag || post.tags.includes(tag)) && (!query.trim() || matching.has(`posts/${post.slug}`)))
    .sort((a, b) => order === "oldest" ? a.date.localeCompare(b.date) : order === "title" ? a.title.localeCompare(b.title) : b.date.localeCompare(a.date));
  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort();
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: key === "q" });
  }
  const busy = loading || (Boolean(query.trim()) && isLoading);
  return (
    <div className="library-page">
      <header className="page-heading">
        <h1>Articles</h1>
        <p>Ideas and practical lessons on software engineering, Power Platform, and building with code.</p>
      </header>
      <form className="library-filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="search-field">Search articles
          <input type="search" value={query} onChange={(event) => update("q", event.target.value)} placeholder="Search titles, topics, and article text…" />
        </label>
        <label>Topic
          <select value={tag} onChange={(event) => update("tag", event.target.value)}>
            <option value="">All topics</option>
            {tags.map((topic) => <option key={topic} value={topic}>{topic.replace(/^series-/, "Series: ").replaceAll("-", " ")}</option>)}
          </select>
        </label>
        <label>Sort
          <select value={order} onChange={(event) => update("sort", event.target.value)}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title</option>
          </select>
        </label>
        <button type="button" onClick={() => setParams({})} disabled={!params.size}>Clear</button>
      </form>
      {error || searchError ? <p role="alert">{error || searchError}</p> : <>
        <p className="result-count" role="status">{busy ? "Loading articles…" : `${visible.length} ${visible.length === 1 ? "article" : "articles"}${query ? ` matching “${query}”` : ""}`}</p>
        {!busy && visible.length === 0 && <div className="empty-state"><h2>No articles found</h2><p>Try another keyword or clear your topic filter.</p></div>}
        <ul className="article-list">
          {visible.map((post) => <li key={post.slug}>
            <div className="article-row">
              <span className="article-symbol" aria-hidden="true">▤</span>
              <div>
                <Link className="article-title" to={`/posts/${post.slug}`}>{post.title}</Link>
                <p>{post.description}</p>
                <div className="article-topics">{post.tags.filter((topic) => !topic.startsWith("series-")).slice(0, 3).map((topic) => <button key={topic} type="button" onClick={() => update("tag", topic)}>{topic.replaceAll("-", " ")}</button>)}</div>
              </div>
              <time dateTime={post.date}>{new Date(`${post.date}T12:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</time>
            </div>
          </li>)}
        </ul>
      </>}
      <section className="library-series" aria-labelledby="series-heading">
        <h2 id="series-heading">Read a series</h2>
        <p>Follow an idea from its first steps to the bigger picture.</p>
        {series.map((item) => <Link key={item.slug} to={`/series/${item.slug}`}><span>{item.title}</span><small>{item.posts.length} articles →</small></Link>)}
      </section>
    </div>
  );
}
