import Link from "next/link";
import type { CardData } from "@/lib/posts";

/**
 * 站内文章卡片。
 *
 * 引用语义：标题与摘要实时读取，所以卡片永远和被引用的文章一致。
 * 文章下线后卡片会变成一条明确的说明，而不是空白或断链。
 */
export function PostCard({ data }: { data: CardData }) {
  if (data.missing) {
    return (
      <div className="embed-card is-missing">
        <div className="embed-label">站内文章</div>
        <p className="embed-title">
          这篇被引用的文章已不可用（{data.slug}）
        </p>
      </div>
    );
  }

  return (
    <Link
      href={`/posts/${encodeURIComponent(data.slug)}`}
      className="embed-card"
    >
      <div className="embed-label">站内文章</div>
      <p className="embed-title">{data.title}</p>
      {data.excerpt ? (
        <p className="embed-excerpt">{data.excerpt}</p>
      ) : null}
    </Link>
  );
}
