import Link from "next/link";
import { formatCompactDate } from "@/lib/format";
import type { PostSummary } from "@/lib/posts";

export function PostList({ posts }: { posts: PostSummary[] }) {
  return (
    <ol className="post-list">
      {posts.map((post) => (
        <li
          key={post.id}
          className={`post-item${post.coverImage ? " has-cover" : ""}`}
        >
          <time dateTime={post.publishedAt?.toISOString() ?? undefined}>
            {formatCompactDate(post.publishedAt)}
          </time>

          <div>
            <h2>
              <Link href={`/${encodeURIComponent(post.slug)}`}>
                {post.title}
              </Link>
            </h2>
            {post.excerpt ? <p>{post.excerpt}</p> : null}
            {post.tags.length > 0 ? (
              <div className="tag-row">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/tags/${encodeURIComponent(tag)}`}
                    className="tag"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {post.coverImage ? (
            <Link
              href={`/${encodeURIComponent(post.slug)}`}
              className="post-item-cover"
              aria-hidden="true"
              tabIndex={-1}
            >
              {/* 列表缩略图同样固定比例、居中裁剪 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.coverImage} alt="" loading="lazy" />
            </Link>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
