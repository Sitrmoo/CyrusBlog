import type { Metadata } from "next";
import Link from "next/link";
import { formatCompactDate } from "@/lib/format";
import { pageMetadata } from "@/lib/og";
import { listPublishedPosts } from "@/lib/posts";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "归档",
  description: "全部文章，按年份排列。",
  path: "/archive",
});

export default async function ArchivePage() {
  const posts = await listPublishedPosts(500);

  const byYear = new Map<string, typeof posts>();
  for (const post of posts) {
    const year = post.publishedAt
      ? String(post.publishedAt.getFullYear())
      : "未标注";
    const bucket = byYear.get(year) ?? [];
    bucket.push(post);
    byYear.set(year, bucket);
  }

  const years = [...byYear.keys()].sort((a, b) => b.localeCompare(a));

  return (
    <div className="shell">
      <p className="eyebrow">Archive / 归档</p>
      <h1 className="page-title">归档</h1>
      <p className="page-sub">共 {posts.length} 篇</p>

      {years.length === 0 ? (
        <p className="empty-state">还没有任何文章。</p>
      ) : (
        <div className="archive">
          {years.map((year) => (
            <section key={year} className="archive-year">
              <h2 className="archive-year-label">{year}</h2>
              <ul className="archive-list">
                {(byYear.get(year) ?? []).map((post) => (
                  <li key={post.id}>
                    <time>{formatCompactDate(post.publishedAt)}</time>
                    <Link
                      href={`/posts/${encodeURIComponent(post.slug)}`}
                    >
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
