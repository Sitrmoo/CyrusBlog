import Link from "next/link";
import { formatCompactDate } from "@/lib/format";
import type { PostSummary } from "@/lib/posts";

export function PostList({ posts }: { posts: PostSummary[] }) {
  return (
    <ol className="post-list">
      {posts.map((post) => (
        <li key={post.id} className="post-item">
          <time dateTime={post.publishedAt?.toISOString() ?? undefined}>
            {formatCompactDate(post.publishedAt)}
          </time>
          <div>
            <h2>
              <Link href={`/posts/${encodeURIComponent(post.slug)}`}>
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
        </li>
      ))}
    </ol>
  );
}
