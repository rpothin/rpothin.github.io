import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useCatalog } from "../hooks/useCatalog";

export function SeriesPage({ onMeta }: { onMeta: (meta: { title: string; path: string; readingTime: number }) => void }) {
  const { slug } = useParams();
  const { posts, series, loading, error } = useCatalog();
  const item = series.find((entry) => entry.slug === slug);
  useEffect(() => {
    if (!loading) onMeta({ title: item?.title || "Series", path: slug ? `series/${slug}` : "series", readingTime: 0 });
  }, [loading, item, slug, onMeta]);
  if (error) return <div className="library-page" role="alert">{error}</div>;
  if (loading) return <div className="library-page" role="status">Loading series…</div>;
  if (slug && !item) return <div className="library-page"><h1>Series not found</h1><Link to="/series">Browse series</Link></div>;
  return (
    <div className="library-page series-page">
      {item ? <>
        <Link className="back-link" to="/series">← All series</Link>
        <header className="page-heading"><h1>{item.title}</h1><p>{item.description}</p></header>
        <div className="series-summary"><span>{item.posts.length} articles · Curated reading order</span><Link to={`/posts/${item.posts[0]}`}>Start reading →</Link></div>
        <h2>In this series</h2>
        <ol className="series-articles">{item.posts.map((postSlug) => {
          const post = posts.find((entry) => entry.slug === postSlug)!;
          return <li key={postSlug}><Link to={`/posts/${postSlug}`}>{post.title}</Link><p>{post.description}</p><time dateTime={post.date}>{post.date}</time></li>;
        })}</ol>
        <Link to={`/?tag=${encodeURIComponent(item.tag)}`}>Find these articles in the library</Link>
      </> : <>
        <header className="page-heading"><h1>Series</h1><p>Connected articles. A little context, a clear starting point, and room to explore.</p></header>
        <div className="series-overviews">{series.map((entry) => <section key={entry.slug}>
          <span className="series-symbol" aria-hidden="true">▧</span>
          <h2><Link to={`/series/${entry.slug}`}>{entry.title}</Link></h2>
          <p>{entry.description}</p><small>{entry.posts.length} articles</small>
          <Link className="overview-link" to={`/series/${entry.slug}`}>View overview →</Link>
        </section>)}</div>
      </>}
    </div>
  );
}
