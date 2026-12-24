import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import lunr from "lunr";
import type { GlobalSearchDocument } from "../globalSearch";
import { Icon } from "../components/Icon";

type SearchDocument = Omit<GlobalSearchDocument, "content">;
type SearchData = { index: lunr.Index; documents: Map<string, SearchDocument> };

function findResults(query: string, data: SearchData | null): { results: SearchDocument[]; error: string } {
  if (!query.trim() || !data) return { results: [], error: "" };
  try {
    const matches = data.index.search(query);
    const results: SearchDocument[] = [];
    for (const match of matches) {
      const document = data.documents.get(match.ref);
      if (!document) return { results: [], error: "Search data is inconsistent. Please reload to try again." };
      results.push(document);
    }
    return { results, error: "" };
  } catch {
    return { results: [], error: "That search could not be understood. Try a simple keyword." };
  }
}

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const [data, setData] = useState<SearchData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [indexResponse, documentsResponse] = await Promise.all([
          fetch("/global-search-index.json", { signal: controller.signal }),
          fetch("/global-search-documents.json", { signal: controller.signal }),
        ]);
        if (!indexResponse.ok || !documentsResponse.ok) throw new Error("Global search data request failed");
        const index = lunr.Index.load(await indexResponse.json());
        const documents: SearchDocument[] = await documentsResponse.json();
        if (!controller.signal.aborted) setData({ index, documents: new Map(documents.map((item) => [item.id, item])) });
      } catch (reason: unknown) {
        if (!controller.signal.aborted) {
          console.error("Failed to load global search:", reason);
          setError("Search is unavailable. Please reload to try again.");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const search = findResults(query, data);
  function updateQuery(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set("q", value); else next.delete("q");
    setParams(next, { replace: true });
  }
  return <div className="sessions-surface">
    <header className="surface-header"><h1>Search</h1><span>Articles, series, projects, modules and talks</span></header>
    <div className="sessions-content">
      <form className="session-filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="session-search"><span className="sr-only">Search the whole site</span><Icon name="search" />
          <input id="global-search" type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Search the whole site…" />
        </label>
      </form>
      {error || search.error ? <p role="alert" className="surface-message">{error || search.error}</p> : !data
        ? <p role="status" className="surface-message">Loading search…</p>
        : !query.trim() ? <p className="surface-message">Search across articles, series and work.</p>
        : <><p className="session-count" role="status">{search.results.length} {search.results.length === 1 ? "result" : "results"}</p>
          {search.results.length === 0 ? <div className="empty-state"><h2>No results found</h2><p>Try another keyword.</p></div>
            : <ul className="project-list search-results">{search.results.map((result) => <li key={result.id}><div>
              <Link to={result.id}>{result.title}</Link><p>{result.description}</p><small>{result.kind}</small>
            </div></li>)}</ul>}</>}
    </div>
  </div>;
}
