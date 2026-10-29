"use client";

import { useEffect, useRef } from "react";
import { MessageSquareText } from "lucide-react";

export type DashboardPost = {
  id: string;
  authorName: string;
  createdAt: string;
  content: string;
  authorRole?: string;
};

export default function InfinitePostFeed({
  posts = [],
  hasMore = false,
  isLoadingMore = false,
  error,
  onLoadMore,
}: {
  posts?: DashboardPost[];
  hasMore?: boolean;
  isLoadingMore?: boolean;
  error?: string;
  onLoadMore?: () => void;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore || !onLoadMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onLoadMore();
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, onLoadMore]);

  return (
    <section aria-label="Company posts" className="space-y-3">
      <h2 className="dashboard-heading text-base font-semibold">Posts</h2>
      {posts.map((post) => {
        const initials = post.authorName
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase();
        const createdAt = new Date(post.createdAt);
        const dateLabel = Number.isNaN(createdAt.getTime())
          ? post.createdAt
          : new Intl.DateTimeFormat(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(createdAt);

        return (
          <article key={post.id} className="dashboard-card app-theme-border rounded-md border p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="app-theme-accent-surface app-theme-accent grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold">
                {initials || "?"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="dashboard-primary-text truncate text-sm font-semibold">{post.authorName}</p>
                <p className="dashboard-muted text-xs">
                  {post.authorRole ? `${post.authorRole} · ` : ""}
                  <time dateTime={Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString()}>
                    {dateLabel}
                  </time>
                </p>
              </div>
            </div>
            <p className="dashboard-primary-text mt-4 whitespace-pre-wrap break-words text-sm leading-6">
              {post.content}
            </p>
          </article>
        );
      })}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!posts.length && !isLoadingMore && !error && (
        <div className="dashboard-card app-theme-border flex min-h-24 items-center justify-center gap-2 rounded-md border px-4 text-center">
          <MessageSquareText className="dashboard-muted size-4" />
          <p className="dashboard-muted text-sm">No posts to show yet.</p>
        </div>
      )}
      {isLoadingMore && (
        <p role="status" className="dashboard-muted py-3 text-center text-sm">Loading more posts...</p>
      )}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
    </section>
  );
}
