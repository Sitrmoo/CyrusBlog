import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/og";
import { listTags } from "@/lib/posts";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "标签",
  description: "按标签浏览全部文章。",
  path: "/tags",
});

export default async function TagsPage() {
  const tags = await listTags();

  return (
    <div className="shell">
      <p className="eyebrow">Tags / 标签</p>
      <h1 className="page-title">标签</h1>

      {tags.length === 0 ? (
        <p className="empty-state">还没有任何标签。</p>
      ) : (
        <div className="tag-cloud">
          {tags.map((entry) => (
            <Link
              key={entry.tag}
              href={`/tags/${encodeURIComponent(entry.tag)}`}
              className="tag tag-lg"
            >
              #{entry.tag}
              <span className="tag-count">{entry.count}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
