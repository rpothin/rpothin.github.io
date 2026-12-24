import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import { useCatalog } from "../hooks/useCatalog";
import type { WorkLink } from "../workTypes";

function ResourceLinks({ links }: { links: WorkLink[] }) {
  if (!links.length) return null;
  return <ul className="work-links">{links.map((link) =>
    <li key={`${link.label}-${link.url}`}><a href={link.url}>{link.label}</a></li>)}</ul>;
}

export function WorkPage({ onMeta }: { onMeta: (meta: { title: string; path: string; readingTime: number; canvas?: "error" }) => void }) {
  const { slug } = useParams();
  const { pathname, hash } = useLocation();
  const { work, posts, series, loading, error } = useCatalog();
  const collection = work.find((item) => item.slug === slug);

  useEffect(() => {
    if (loading || error) return;
    if (slug && !collection) {
      onMeta({ title: `Work not found — ${slug}`, path: pathname, readingTime: 0, canvas: "error" });
      return;
    }
    onMeta({ title: collection?.title || "Work", path: slug ? `/work/${slug}` : "/work", readingTime: 0 });
  }, [loading, error, slug, collection, pathname, onMeta]);

  useEffect(() => {
    if (!hash || loading || error || !collection) return;
    const id = hash.slice(1);
    if (!collection.entries.some((entry) => entry.slug === id)) return;
    let secondFrame = 0;
    const frame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        const target = document.getElementById(id);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "start" });
      });
    });
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(secondFrame); };
  }, [hash, loading, error, collection]);

  if (error) return <div className="library-page" role="alert">{error}</div>;
  if (loading) return <div className="library-page" role="status">Loading work…</div>;
  if (slug && !collection) return <div className="library-page not-found-page"><h1>Work not found</h1><p>No work collection exists at <code>{pathname}</code>.</p><div><Link to="/work">Browse work</Link></div></div>;
  if (!collection) return <div className="project-surface">
    <header className="project-heading"><h1>Work</h1><p>Open-source projects, infrastructure tools, and presentations. Explore a collection for source code and resources.</p></header>
    {work.length === 0 ? <p className="surface-message">No work collections are available yet.</p> : <ul className="project-list work-collections">{work.map((item) => <li key={item.slug}><div>
      <Link to={`/work/${item.slug}`}>{item.title}</Link><p>{item.summary}</p>
      {item.entries.length > 0 && <small>{item.entries.length} {item.entries[0].kind === "module" ? "modules" : "sessions"}</small>}
    </div></li>)}</ul>}
  </div>;
  return <div className="project-surface work-surface">
    <nav aria-label="Work navigation"><Link to="/work">← All work</Link></nav>
    <header className="project-heading"><h1>{collection.title}</h1><p>{collection.description}</p><ResourceLinks links={collection.links} /></header>
    {collection.entries.length > 0 && <section aria-labelledby="work-entries">
      <h2 id="work-entries">{collection.entries[0].kind === "module" ? "Modules" : "Sessions"}</h2>
      <ul className="work-entries">{collection.entries.map((entry) => <li key={entry.slug}>
        <article id={entry.slug} tabIndex={-1} className="work-entry">
          <h3><a href={`#${entry.slug}`}>{entry.title}</a></h3>
          {(entry.event || entry.dateLabel || entry.language || entry.attribution) && <p className="work-entry-meta">{[entry.event, entry.dateLabel, entry.language, entry.attribution].filter(Boolean).join(" · ")}</p>}
          <p>{entry.summary}</p>
          {entry.notes && <p>{entry.notes}</p>}
          <ResourceLinks links={entry.links} />
        </article>
      </li>)}</ul>
    </section>}
    {(collection.relatedPosts.length > 0 || collection.relatedSeries.length > 0) && <section className="work-related" aria-labelledby="work-related">
      <h2 id="work-related">Related reading</h2><ul>
        {collection.relatedSeries.map((seriesSlug) => { const item = series.find((value) => value.slug === seriesSlug); return item && <li key={seriesSlug}><Link to={`/series/${item.slug}`}>{item.title} (article series)</Link></li>; })}
        {collection.relatedPosts.map((postSlug) => { const post = posts.find((value) => value.slug === postSlug); return post && <li key={postSlug}><Link to={`/posts/${post.slug}`}>{post.title}</Link></li>; })}
      </ul>
    </section>}
  </div>;
}
