import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { Icon } from "../components/Icon";
import { useCatalog } from "../hooks/useCatalog";
import { filterWorkItems, matchingWorkEntries, shouldFocusWorkCollection, workDetailUrl, workFilter, workItems, workLabels, workListUrl } from "../workItems";
import type { WorkFilter, WorkItem } from "../workItems";
import type { WorkLink } from "../workTypes";

const filters: { value: WorkFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "projects", label: "Projects" },
  { value: "modules", label: "Modules" },
  { value: "talks", label: "Talks" },
  { value: "collections", label: "Collections" },
];

function ResourceLinks({ links }: { links: WorkLink[] }) {
  if (!links.length) return null;
  return <ul className="work-resources">{links.map((link) =>
    <li key={`${link.label}-${link.url}`}><a href={link.url}>{link.label}</a></li>)}</ul>;
}

function Labels({ item }: { item: WorkItem }) {
  return <span className="work-labels">{item.labels.map((label, index) =>
    <span key={label} className={`work-label ${index === 0 ? `work-label-${item.category}` : "work-label-topic"}`}>{label}</span>)}</span>;
}

function WorkRow({ item, search, query = "" }: { item: WorkItem; search: string; query?: string }) {
  const matches = matchingWorkEntries(item, query);
  return <li className="work-row"><Link to={workDetailUrl(item, search)} className="work-row-link">
    <Icon name={item.category === "talks" ? "person" : item.category === "collections" ? "folder" : "layers"} />
    <span className="work-row-content">
      <span className="work-row-heading"><strong>{item.title}</strong><Labels item={item} /></span>
      <span className="work-row-meta"><span className="work-row-context">{item.context}</span><span className="work-row-summary">{item.summary}</span></span>
      {matches.length > 0 && <span className="work-row-match">Matched in: {matches.slice(0, 2).map((entry) => entry.title).join(", ")}{matches.length > 2 && ` and ${matches.length - 2} more`}</span>}
    </span>
  </Link></li>;
}

export function WorkPage({ onMeta }: { onMeta: (meta: { title: string; path: string; readingTime: number; canvas?: "error" }) => void }) {
  const { slug } = useParams();
  const { pathname, hash, search } = useLocation();
  const previousLocation = useRef({ pathname, hash });
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { work, posts, series, loading, error } = useCatalog();
  const collection = work.find((item) => item.slug === slug);
  const entry = collection?.entries.find((item) => `#${item.slug}` === hash);
  const items = workItems(work);
  const selected = workFilter(params.get("type"));
  const query = params.get("q") || "";
  const label = params.get("label") || "";

  useEffect(() => {
    if (loading || error) return;
    if (slug && !collection) {
      onMeta({ title: `Work not found — ${slug}`, path: pathname, readingTime: 0, canvas: "error" });
      return;
    }
    onMeta({ title: collection?.title || "Work", path: slug ? `/work/${slug}` : "/work", readingTime: 0 });
  }, [loading, error, slug, collection, pathname, onMeta]);

  useEffect(() => {
    if (loading || error) return;
    const previous = previousLocation.current;
    previousLocation.current = { pathname, hash };
    const focusCollection = shouldFocusWorkCollection(previous, { pathname, hash }, collection);
    if (!entry && !focusCollection) return;
    let secondFrame = 0;
    const frame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        const target = entry ? document.getElementById(entry.slug) : document.querySelector<HTMLElement>(".work-detail-header h1");
        target?.focus({ preventScroll: true });
        if (entry) target?.scrollIntoView({ block: "start" });
        else document.getElementById("main-content")?.scrollTo(0, 0);
      });
    });
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(secondFrame); };
  }, [pathname, hash, collection, entry, loading, error]);

  function updateQuery(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set("q", value); else next.delete("q");
    setParams(next, { replace: true });
  }
  function updateLabel(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set("label", value); else next.delete("label");
    setParams(next);
  }
  function updateType(value: string) {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("type"); else next.set("type", value);
    setParams(next);
  }

  if (error) return <div className="library-page" role="alert">{error}</div>;
  if (loading) return <div className="library-page" role="status">Loading work…</div>;
  if (slug && !collection) return <div className="library-page not-found-page"><h1>Work not found</h1><p>No work collection exists at <code>{pathname}</code>.</p><div><Link to={workListUrl(search)}>Browse work</Link></div></div>;
  if (collection && hash && hash !== "#main-content" && !entry) return <div className="library-page not-found-page"><h1>Work item not found</h1><p>No item exists at <code>{pathname}{hash}</code>.</p><div><Link to={`/work/${collection.slug}${search}`}>Open {collection.title}</Link><Link to={workListUrl(search)}>Browse work</Link></div></div>;
  if (!collection) {
    const topLevel = items.filter((item) => !item.entry);
    const labels = workLabels(topLevel);
    const visible = filterWorkItems(topLevel, selected, query, label);
    const activeFilters = Number(!!query) + Number(selected !== "all") + Number(!!label);
    const filterButtonLabel = `${filtersOpen ? "Hide filters" : "Show filters"}${activeFilters ? ` (${activeFilters} active)` : ""}`;
    return <div className="work-index">
      <header className="work-index-header"><h1>Work</h1><p>Open-source projects, modules, and presentations.</p></header>
      <div className="work-list-content">
        <div className="work-toolbar">
          <button type="button" className="work-filter-toggle" aria-label={filterButtonLabel} title={filterButtonLabel} aria-expanded={filtersOpen} aria-controls="work-filters" onClick={() => setFiltersOpen((open) => !open)}>
            <Icon name="filter" />
            {activeFilters > 0 && <span className="work-filter-indicator" aria-hidden="true" />}
          </button>
        </div>
        <div id="work-filters" hidden={!filtersOpen}>
          <form className="session-filters work-filter-bar" role="search" onSubmit={(event) => event.preventDefault()}>
            <label className="session-search"><span className="sr-only">Filter work</span><Icon name="search" />
              <input type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Filter work…" />
            </label>
            <label className="filter-control"><span>Type</span><select value={selected || params.get("type") || "all"} onChange={(event) => updateType(event.target.value)}>
              {!selected && <option value={params.get("type") || ""}>Unknown type: {params.get("type")}</option>}
              {filters.map((filter) => <option key={filter.value} value={filter.value}>{filter.value === "all" ? "All types" : filter.label}</option>)}
            </select></label>
            <label className="filter-control work-label-filter"><span>Label</span><select value={label} onChange={(event) => updateLabel(event.target.value)}>
              <option value="">All labels</option>
              {label && !labels.includes(label) && <option value={label}>Unknown label: {label}</option>}
              {labels.map((value) => <option key={value} value={value}>{value}</option>)}
            </select></label>
            {activeFilters > 0 && <button className="clear-filters" type="button" onClick={() => setParams({})}>Clear filters</button>}
          </form>
        </div>
        {!selected || (label && !labels.includes(label)) ? <p className="surface-message" role="alert">Unknown work filter. Open filters and clear them to see all work.</p>
          : <><p className="work-result-count" role="status">{visible.length} {visible.length === 1 ? "item" : "items"}</p>
            {visible.length ? <ul className="work-list">{visible.map((item) => <WorkRow key={workDetailUrl(item)} item={item} search={search} query={query} />)}</ul>
              : <div className="empty-state"><h2>No work found</h2><p>Try another keyword or clear the filters.</p></div>}</>}
      </div>
    </div>;
  }

  const current = items.find((item) => item.collection.slug === collection.slug && (entry ? item.entry?.slug === entry.slug : !item.entry));
  if (!current) return <div className="library-page" role="alert">Unable to display this work. Please reload to try again.</div>;
  const members = items.filter((item) => item.collection.slug === collection.slug && item.entry);
  return <div className="work-detail">
    <nav className="work-breadcrumb" aria-label="Work navigation">
      <Link to={workListUrl(search)}>Work</Link><span aria-hidden="true">/</span>
      {entry ? <><Link to={`/work/${collection.slug}${search}`}>{collection.title}</Link><span aria-hidden="true">/</span><span aria-current="page">{entry.title}</span></> : <span aria-current="page">{collection.title}</span>}
    </nav>
    <div className="work-detail-layout">
      <article className="work-detail-main">
        <header className="work-detail-header">
          <h1 id={entry?.slug} tabIndex={-1}>{current.title}</h1>
          <Labels item={current} />
        </header>
        <section className="work-detail-section" aria-labelledby="work-about">
          <h2 id="work-about">About</h2>
          <p>{entry ? entry.summary : collection.description}</p>
          {entry?.notes && <p>{entry.notes}</p>}
        </section>
        <section className="work-detail-section" aria-labelledby="work-resources">
          <h2 id="work-resources">Resources</h2>
          <ResourceLinks links={entry ? entry.links : collection.links} />
          {(entry ? entry.links : collection.links).length === 0 && <p>No resources are listed yet.</p>}
        </section>
        {!entry && members.length > 0 && <section className="work-detail-section" aria-labelledby="work-members">
          <h2 id="work-members">{members[0].category === "modules" ? "Modules" : "Sessions"}</h2>
          <ul className="work-list work-member-list">{members.map((item) => <WorkRow key={workDetailUrl(item)} item={item} search={search} />)}</ul>
        </section>}
      </article>
      <aside className="work-metadata" aria-label="Work details">
        <section><h2>Labels</h2><Labels item={current} /></section>
        {entry && <section><h2>Collection</h2><Link to={`/work/${collection.slug}${search}`}>{collection.title}</Link></section>}
        {entry?.event && <section><h2>Event</h2><p>{entry.event}</p></section>}
        {entry?.dateLabel && <section><h2>Date</h2><p>{entry.dateLabel}</p></section>}
        {entry?.language && <section><h2>Language</h2><p>{entry.language}</p></section>}
        {entry?.attribution && <section><h2>Attribution</h2><p>{entry.attribution}</p></section>}
        {!entry && (collection.relatedPosts.length > 0 || collection.relatedSeries.length > 0) && <section>
          <h2>Related reading</h2><ul>
            {collection.relatedSeries.map((seriesSlug) => { const item = series.find((value) => value.slug === seriesSlug); return item && <li key={seriesSlug}><Link to={`/series/${item.slug}`}>{item.title} (article series)</Link></li>; })}
            {collection.relatedPosts.map((postSlug) => { const post = posts.find((value) => value.slug === postSlug); return post && <li key={postSlug}><Link to={`/posts/${post.slug}`}>{post.title}</Link></li>; })}
          </ul>
        </section>}
      </aside>
    </div>
  </div>;
}
