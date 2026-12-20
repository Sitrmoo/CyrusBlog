import Link from "next/link";
import { formatCompactDate } from "@/lib/format";
import type { PostSummary } from "@/lib/posts";

export function PostList({ posts }: { posts: PostSummary[] }) {
  return (
    <ol className="post-list">
      {posts.map((post) => {
        const href = `/${encodeURIComponent(post.slug)}`;

        return (
          <li key={post.id}>
            <article className="post-card paper-card">
              <div className="post-card-main">
                <h2 className="post-card-title">
                  <Link href={href}>{post.title}</Link>
                </h2>
                {post.excerpt ? (
                  <p className="post-card-excerpt">{post.excerpt}</p>
                ) : null}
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

              <div className="post-card-side">
                <time
                  className="post-card-date"
                  dateTime={post.publishedAt?.toISOString() ?? undefined}
                >
                  {formatCompactDate(post.publishedAt)}
                </time>

                {post.coverImage ? (
                  <Link
                    href={href}
                    className="post-card-cover"
                    aria-hidden="true"
                    tabIndex={-1}
                  >
                    {/* 缩略图固定 16:9，居中裁剪 */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={post.coverImage} alt="" loading="lazy" />
                  </Link>
                ) : null}
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
