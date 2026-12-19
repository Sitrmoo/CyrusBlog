import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { shanghaiDateParts } from "@/lib/format";
import { pageMetadata } from "@/lib/og";
import { listPublishedPosts, type PostSummary } from "@/lib/posts";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "归档",
  description: "全部文章，按年份排列。",
  path: "/archive",
});

export default async function ArchivePage() {
  const posts = await listPublishedPosts(500);

  // year -> month-day -> posts（列表已按发布时间倒序）
  const byYear = new Map<string, Map<string, PostSummary[]>>();
  for (const post of posts) {
    if (!post.publishedAt) continue;
    const { year, monthDay } = shanghaiDateParts(post.publishedAt);
    const dates = byYear.get(year) ?? new Map<string, PostSummary[]>();
    const list = dates.get(monthDay) ?? [];
    list.push(post);
    dates.set(monthDay, list);
    byYear.set(year, dates);
  }

  const years = [...byYear.keys()].sort((a, b) => b.localeCompare(a));

  return (
    <PageShell title="归档" description={`共 ${posts.length} 篇文章`}>
      {years.length === 0 ? (
        <p className="empty-state">还没有任何文章。</p>
      ) : (
        <div className="archive-list-container">
          {years.map((year) => {
            const dates = byYear.get(year);
            if (!dates) return null;
            const count = [...dates.values()].reduce(
              (sum, list) => sum + list.length,
              0,
            );

            return (
              <section key={year} className="archive-year-block">
                <div className="archive-item-header">
                  <span className="archive-year">{year}</span>
                  <span className="archive-year-count">{count}</span>
                </div>

                <ul className="archive-timeline">
                  {[...dates.entries()].map(([monthDay, list]) => (
                    <li
                      key={monthDay}
                      className="archive-entry"
                      data-date={monthDay}
                    >
                      {list.map((post) => (
                        <Link
                          key={post.id}
                          href={`/${encodeURIComponent(post.slug)}`}
                          className="archive-link"
                        >
                          <span className="archive-title">{post.title}</span>
                        </Link>
                      ))}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
