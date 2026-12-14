import { Fragment, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useCatalog } from "../hooks/useCatalog";
import { useSearch } from "../hooks/useSearch";
import { Icon } from "../components/Icon";
import { displayPostTitle } from "../workspace";

interface HomePageProps {
  onMeta: (meta: { title: string; path: string; readingTime: number; search?: string; canvas?: "library" }) => void;
  pinned: ReadonlySet<string>;
  onTogglePin: (slug: string) => void;
}

export function HomePage({ onMeta, pinned, onTogglePin }: HomePageProps) {
  const { posts, series, loading, error } = useCatalog();
  const [params, setParams] = useSearchParams();
  const { search } = useLocation();
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const query = params.get("q") || "";
  const { results, isLoading, error: searchError } = useSearch(query);
  const tag = params.get("tag") || "";
  const projectSlug = params.get("series") || "";
  const onlyPinned = params.get("pinned") === "true";
  const order = params.get("sort") || "newest";
  useEffect(() => { onMeta({ title: "Library", path: "/library", readingTime: 0, search, canvas: "library" }); }, [onMeta, search]);
  const matching = new Set(results.map((result) => result.ref));
  const selectedProject = series.find((item) => item.slug === projectSlug);
  const visible = posts.filter((post) => (!tag || post.tags.includes(tag)) &&
    (!projectSlug || selectedProject?.posts.includes(post.slug)) &&
    (!onlyPinned || pinned.has(post.slug)) &&
    (!query.trim() || matching.has(`posts/${post.slug}`)))
    .sort((a, b) => order === "oldest" ? a.date.localeCompare(b.date) : order === "title" ? a.title.localeCompare(b.title) : b.date.localeCompare(a.date));
  const groups = visible.length ? [{ id: "posts", title: "Posts", posts: visible }] : [];
  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort();
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: key === "q" });
  }
  function toggleGroup(id: string) {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  const busy = loading || (Boolean(query.trim()) && isLoading);
  return (
    <div className="sessions-surface">
      <header className="surface-header"><h1>Library</h1><span>All published posts</span></header>
      <div className="sessions-content">
        <form className="session-filters" role="search" onSubmit={(event) => event.preventDefault()}>
          <label className="session-search"><span className="sr-only">Search posts</span><Icon name="search" />
            <input id="post-search" type="search" value={query} onChange={(event) => update("q", event.target.value)} placeholder="Search posts…" />
          </label>
          <label className="filter-control"><span>Project</span>
            <select value={projectSlug} onChange={(event) => update("series", event.target.value)}>
              <option value="">Any</option>{series.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
            </select>
          </label>
          <label className="filter-control"><span>Topic</span>
            <select value={tag} onChange={(event) => update("tag", event.target.value)}>
              <option value="">Any</option>{tags.map((topic) => <option key={topic} value={topic}>{topic.replace(/^series-/, "Series: ").replaceAll("-", " ")}</option>)}
            </select>
          </label>
          <label className="filter-control"><span>Pinned</span>
            <select value={onlyPinned ? "true" : ""} onChange={(event) => update("pinned", event.target.value)}><option value="">Any</option><option value="true">This visit</option></select>
          </label>
          <label className="filter-control"><span>Sort</span>
            <select value={order} onChange={(event) => update("sort", event.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="title">Name</option></select>
          </label>
          <button type="button" className="clear-filters" onClick={() => setParams({})} disabled={!params.size}>Clear</button>
        </form>
        {error || searchError ? <p className="surface-message" role="alert">{error || searchError}</p> : <>
          <p className="session-count" role="status">{busy ? "Updating results…" : `${visible.length} ${visible.length === 1 ? "post" : "posts"}${query ? ` matching “${query}”` : ""}`}</p>
          {!busy && visible.length === 0 && <div className="empty-state"><h2>No posts found</h2><p>Try another keyword or clear your filters.</p></div>}
          {visible.length > 0 && <table className="sessions-table">
            <caption className="sr-only">All published posts, with publication dates and topics</caption>
            <colgroup>
              <col className="session-name-column" />
              <col className="session-date-column" />
              <col className="session-topic-column" />
              <col className="session-pin-column" />
            </colgroup>
            <thead><tr><th scope="col">Name</th><th scope="col">Published</th><th scope="col">Topic</th><th scope="col"><span className="sr-only">Pin for this visit</span></th></tr></thead>
            {groups.map((group) => <Fragment key={group.id}><tbody>
              <tr className="session-group-header"><th colSpan={4} scope="colgroup">
                <button type="button" aria-expanded={!collapsed.has(group.id)} aria-controls={`group-${group.id.replace("/", "-")}`} onClick={() => toggleGroup(group.id)}>
                  <Icon name="chevron" className={collapsed.has(group.id) ? "" : "is-expanded"} /><Icon name="folder" /><span>{group.title}</span><small>{group.posts.length}</small>
                </button>
              </th></tr>
            </tbody><tbody id={`group-${group.id.replace("/", "-")}`} hidden={collapsed.has(group.id)}>
                {group.posts.map((post) => {
                  const project = series.find((item) => item.posts.includes(post.slug));
                  const title = displayPostTitle(post.title, project);
                  return <tr className="session-row" data-post-slug={post.slug} key={post.slug}>
                  <td className="session-name"><div><Icon name="file" /><Link to={`/posts/${post.slug}`} title={title}>{title}</Link></div>
                    <time className="session-mobile-date" dateTime={post.date}><span className="sr-only">Published: </span>{post.date}</time>
                    <span className="session-mobile-topic"><span className="sr-only">Topic: </span>{post.tags.find((topic) => !topic.startsWith("series-"))?.replaceAll("-", " ") || "No topic"}</span>
                    <details className="session-description"><summary>Details</summary><p>{post.description}</p></details>
                  </td>
                  <td className="session-date"><time dateTime={post.date}>{new Date(`${post.date}T12:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</time></td>
                  <td className="session-topic"><Link to={`/library?tag=${encodeURIComponent(post.tags.find((topic) => !topic.startsWith("series-")) || "")}`}>{post.tags.find((topic) => !topic.startsWith("series-"))?.replaceAll("-", " ") || "—"}</Link></td>
                  <td><button type="button" className={`icon-button pin-post ${pinned.has(post.slug) ? "is-pinned" : ""}`} aria-label={`${pinned.has(post.slug) ? "Unpin" : "Pin"} ${title}`} aria-pressed={pinned.has(post.slug)} onClick={() => onTogglePin(post.slug)}><Icon name="pin" /></button></td>
                </tr>;
                })}
              </tbody></Fragment>)}
          </table>}
        </>}
      </div>
    </div>
  );
}
