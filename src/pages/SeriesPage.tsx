import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useCatalog } from "../hooks/useCatalog";
import { Icon, SeriesIcon } from "../components/Icon";
import { seriesMetadata } from "../seriesMetadata";

export function SeriesPage({ onMeta }: { onMeta: (meta: { title: string; path: string; readingTime: number }) => void }) {
  const { slug } = useParams();
  const { posts, series, loading, error } = useCatalog();
  const item = series.find((entry) => entry.slug === slug);
  useEffect(() => {
    if (!loading) onMeta({ title: item?.title || "Projects", path: slug ? `series/${slug}` : "series", readingTime: 0 });
  }, [loading, item, slug, onMeta]);
  if (error) return <div className="library-page" role="alert">{error}</div>;
  if (loading) return <div className="library-page" role="status">Loading projects…</div>;
  if (slug && !item) return <div className="library-page"><h1>Series not found</h1><Link to="/series">Browse projects</Link></div>;
  const metadata = item ? seriesMetadata(item, posts) : undefined;
  return (
    <div className="project-surface">
      {item ? <>
        <header className="project-heading"><h1>{item.title}</h1><p>{item.description}</p>
          {metadata && <dl className="project-metadata">
            <div><dt>Articles</dt><dd>{metadata.count}</dd></div>
            {metadata.latestPublication && <div><dt>Latest publication</dt><dd><time dateTime={metadata.latestPublication}>{metadata.latestPublication}</time></dd></div>}
            {metadata.commonTopics.length > 0 && <div><dt>Common topics</dt><dd>{metadata.commonTopics.map((topic) => <Link key={topic} to={`/?tag=${encodeURIComponent(topic)}`}>{topic.replaceAll("-", " ")}</Link>)}</dd></div>}
          </dl>}
        </header>
        <details className="overview-group" open>
          <summary><Icon name="chevron" className="disclosure-icon" /><span>Articles</span><small>{item.posts.length}</small></summary>
          <ol className="overview-posts">{item.posts.map((postSlug, index) => {
            const post = posts.find((entry) => entry.slug === postSlug)!;
            return <li key={postSlug}><span className="overview-order">{index + 1}</span><div><Link to={`/posts/${postSlug}`}>{post.title}</Link><details className="overview-description"><summary>Details</summary><p>{post.description}</p></details></div><time className="overview-date" dateTime={post.date}>{post.date}</time><Link className="overview-open" aria-label={`Open ${post.title}`} to={`/posts/${postSlug}`}><Icon name="file" /></Link></li>;
          })}</ol>
        </details>
        <div className="project-actions"><Link to={`/posts/${item.posts[0]}`}>Start reading</Link><Link to={`/?series=${encodeURIComponent(item.slug)}`}>Browse in Library</Link></div>
      </> : <>
        <header className="project-heading"><h1>Projects</h1><p>Article series, organized as projects. Open an Overview to follow their curated reading order.</p></header>
        <details className="overview-group" open><summary><Icon name="chevron" className="disclosure-icon" /><span>Series</span><small>{series.length}</small></summary>
          <ul className="project-list">{series.map((entry) => <li key={entry.slug}><SeriesIcon slug={entry.slug} /><div><Link to={`/series/${entry.slug}`}>{entry.title}</Link><p>{entry.description}</p><small>{entry.posts.length} posts</small></div><Link to={`/series/${entry.slug}`} aria-label={`Open ${entry.title} Overview`}><Icon name="overview" /></Link></li>)}</ul>
        </details>
      </>}
    </div>
  );
}
