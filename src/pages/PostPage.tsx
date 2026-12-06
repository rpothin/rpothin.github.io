import { useState, useEffect, useRef } from "react";
import type React from "react";
import { useParams } from "react-router";
import { AudioPlayer } from "../components/AudioPlayer";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { REPOSITORY_DISCUSSIONS_URL } from "../config";
import type { PostMeta } from "../types";

interface PostPageProps {
  onMeta: (meta: { title: string; path: string; readingTime: number }) => void;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

export function PostPage({ onMeta, scrollContainerRef }: PostPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const [html, setHtml] = useState("");
  const [meta, setMeta] = useState<PostMeta | null>(null);
  const [readingTime, setReadingTime] = useState<number | null>(null);

  // Persists scroll positions per slug across tab switches
  const scrollPositions = useRef<Map<string, number>>(new Map());
  // Holds the scroll position to apply once the incoming post's content loads
  const pendingScroll = useRef<number>(0);

  // When the slug changes: save the current position and set the pending
  // position for the new slug (0 for a fresh post, saved value for a revisit)
  useEffect(() => {
    pendingScroll.current = scrollPositions.current.get(slug ?? "") ?? 0;
    return () => {
      const container = scrollContainerRef?.current;
      scrollPositions.current.set(
        slug ?? "",
        container ? container.scrollTop : window.scrollY,
      );
    };
  }, [slug, scrollContainerRef]);

  // Apply the pending scroll position only after the new content has rendered
  useEffect(() => {
    if (!html) return;
    const container = scrollContainerRef?.current;
    if (container) {
      container.scrollTo(0, pendingScroll.current);
    } else {
      window.scrollTo(0, pendingScroll.current);
    }
  }, [html, scrollContainerRef]);

  const buildBadgeUrl = (
    label: string,
    message: string,
    color: string,
    logo?: string,
  ) => {
    const params = new URLSearchParams({
      label,
      message,
      color,
      style: "flat-square",
    });
    if (logo) {
      params.set("logo", logo);
      params.set("logoColor", "white");
    }
    return `https://img.shields.io/static/v1?${params.toString()}`;
  };

  useEffect(() => {
    if (!slug) return;

    fetch(`/content/posts/${slug}.html`)
      .then((r) => r.text())
      .then((content) => {
        setHtml(content);
        const wordCount = content.replace(/<[^>]*>/g, " ").split(/\s+/).length;
        const readingTime = Math.max(1, Math.round(wordCount / 200));
        setReadingTime(readingTime);

        fetch("/posts-meta.json")
          .then((r) => r.json())
          .then((posts: PostMeta[]) => {
            const post = posts.find((p) => p.slug === slug);
            setMeta(post || null);
            onMeta({
              title: post?.title || slug,
              path: `posts/${slug}`,
              readingTime,
            });
          });
      })
      .catch(console.error);
  }, [slug, onMeta]);

  if (!html) {
    return (
      <div
        className="flex items-center justify-center h-full"
        style={{ color: "var(--vscode-tab-inactiveForeground)" }}
      >
        Loading...
      </div>
    );
  }

  // Remove the first h1 from rendered HTML since we display the title ourselves
  const processedHtml = html.replace(/^\s*<h1[^>]*>.*?<\/h1>\s*/i, "");
  const visibleTags = (meta?.tags || []).filter(
    (tag) => !tag.startsWith("series-"),
  );

  return (
    <div className="max-w-4xl mx-auto p-8">
      {meta && (
        <div className="mb-8">
          <h1
            className="text-3xl font-semibold mb-4"
            style={{ color: "var(--vscode-editor-foreground)" }}
          >
            {meta.title}
          </h1>
          <div className="flex items-center gap-3 flex-wrap mb-4">
            {meta.date && (
              <img
                src={buildBadgeUrl(
                  "Published",
                  new Date(meta.date + "T12:00:00").toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    },
                  ),
                  "007acc",
                  "calendar",
                )}
                alt={`Published ${meta.date}`}
                className="h-5 max-w-full"
              />
            )}
            {readingTime && (
              <img
                src={buildBadgeUrl(
                  "Reading",
                  `${readingTime} min`,
                  "2ecc71",
                  "clock",
                )}
                alt={`${readingTime} min read`}
                className="h-5 max-w-full"
              />
            )}
            {visibleTags.length > 0 && (
              <>
                <span
                  className="text-xs"
                  style={{ color: "var(--vscode-descriptionForeground)" }}
                >
                  Tags
                </span>
                {visibleTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center text-xs px-2 py-0.5 rounded"
                    style={{ background: "#8e44ad", color: "white" }}
                  >
                    {tag}
                  </span>
                ))}
              </>
            )}
          </div>
          {meta.originalUrl && meta.originalPlatform && (
            <p
              className="text-xs mt-1"
              style={{ color: "var(--vscode-descriptionForeground)" }}
            >
              Originally published on{" "}
              <a
                href={meta.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--vscode-textLink-foreground)" }}
              >
                {meta.originalPlatform}
              </a>{" "}
              · Migrated to this site as part of my writing history
            </p>
          )}
        </div>
      )}
      {meta?.audioUrl && <AudioPlayer key={meta.audioUrl} src={meta.audioUrl} title={meta.title} />}
      <MarkdownRenderer html={processedHtml} />
      <section
        aria-labelledby="post-discussions-heading"
        className="mt-10 rounded-md p-5"
        style={{
          background: "var(--vscode-sideBar-background)",
          border: "1px solid var(--vscode-badge-background)",
        }}
      >
        <h2
          id="post-discussions-heading"
          className="text-base font-semibold mb-2"
          style={{ color: "var(--vscode-editor-foreground)" }}
        >
          Questions, comments, or feedback?
        </h2>
        <p
          className="text-sm mb-4"
          style={{ color: "var(--vscode-tab-inactiveForeground)" }}
        >
          If this post sparked an idea or a question, join the conversation in
          the repository discussions.
        </p>
        <a
          href={REPOSITORY_DISCUSSIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded px-3 py-2 text-sm font-medium no-underline hover:underline"
          style={{
            background: "var(--vscode-statusBar-background)",
            color: "var(--vscode-statusBar-foreground)",
          }}
        >
          Visit GitHub Discussions (opens in new tab)
        </a>
      </section>
    </div>
  );
}
