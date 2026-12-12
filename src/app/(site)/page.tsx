import { isDatabaseConfigured } from "@/lib/db";
import { PostList } from "@/components/post-list";
import { listPublishedPosts } from "@/lib/posts";
import { SITE } from "@/lib/site";

export const revalidate = 60;

export default async function HomePage() {
  const posts = await listPublishedPosts();

  return (
    <>
      <section className="hero">
        <div className="shell">
          <p className="eyebrow">Blog / 日志</p>
          <h1 className="display">
            {SITE.name}
            <span className="display-latin">{SITE.latin}</span>
          </h1>
          <p className="tagline">{SITE.tagline}</p>
        </div>
      </section>

      <section className="shell" style={{ paddingTop: "2.5rem" }}>
        <p className="section-title">最近写的</p>
        {posts.length > 0 ? (
          <PostList posts={posts} />
        ) : (
          <p className="empty-state">
            {isDatabaseConfigured() ? (
              <>还没有发布的文章。到 <code>/admin</code> 写第一篇。</>
            ) : (
              <>
                还没有连接数据库。把 Neon 的连接串填进 <code>.env</code> 的{" "}
                <code>DATABASE_URL</code>，再执行 <code>pnpm db:push</code>。
              </>
            )}
          </p>
        )}
      </section>
    </>
  );
}
