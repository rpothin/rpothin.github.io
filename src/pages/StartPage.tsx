import { Link } from "react-router";
import { Icon, SeriesIcon } from "../components/Icon";
import { useCatalog } from "../hooks/useCatalog";
import { displayPostTitle } from "../workspace";

export function StartPage() {
  const { posts, series, loading, error } = useCatalog();
  return <div className="start-page">
    <header className="start-heading"><Icon name="book" /><h1>What will you explore?</h1><p>Raphael Pothin's notes on Power Platform, GitHub, and open source.</p></header>
    <div className="start-actions">
      <Link to="/library"><Icon name="search" /><strong>Browse all posts</strong><span>Search the Library or pick a topic.</span></Link>
      <Link to="/series"><Icon name="project" /><strong>Follow a series</strong><span>Start with a Project Overview.</span></Link>
      <Link to="/work"><Icon name="layers" /><strong>Explore work</strong><span>Open source, tools, and presentations.</span></Link>
      <Link to="/about"><Icon name="person" /><strong>Meet the author</strong><span>Learn about Raphael and this blog.</span></Link>
    </div>
    {error ? <p role="alert">{error}</p> : loading ? <p role="status">Loading posts…</p> : <>
      <section aria-labelledby="home-projects"><h2 id="home-projects">Projects</h2><ul className="start-projects">{series.map((item) => <li key={item.slug}><Link to={`/series/${item.slug}`}><SeriesIcon slug={item.slug} /><span><strong>{item.title}</strong><small>{item.description}</small></span></Link></li>)}</ul></section>
      <section aria-labelledby="home-latest"><h2 id="home-latest">Latest posts</h2><ul className="start-latest">{[...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((post) => { const project = series.find((item) => item.posts.includes(post.slug)); return <li key={post.slug}><Link to={`/posts/${post.slug}`}><Icon name="file" /><span>{displayPostTitle(post.title, project)}</span><time dateTime={post.date}>{post.date}</time></Link></li>; })}</ul></section>
    </>}
  </div>;
}
