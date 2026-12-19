import { isDatabaseConfigured } from "@/lib/db";
import { PostList } from "@/components/post-list";
import { listPublishedPosts } from "@/lib/posts";
import { SITE } from "@/lib/site";

export const revalidate = 60;

export default async function HomePage() {
  const posts = await listPublishedPosts();

  return (
    <>
      <section className="blog-hero">
        <div className="shell">
          <div className="blog-hero-inner animate-fade-in-up">
            <div
              className="dot-pattern blog-hero-dots is-left"
              aria-hidden="true"
            />
            <div
              className="dot-pattern blog-hero-dots is-right"
              aria-hidden="true"
            />
            <h1 className="blog-hero-title">{SITE.name}</h1>
            <p className="blog-hero-sub">{SITE.subtitle}</p>
          </div>
        </div>
      </section>

      <section className="shell">
        <div className="section-head animate-fade-in-up animation-delay-200">
          <span className="section-label">
            <span className="section-label-index">01</span>
            文章
          </span>
          <span className="dotted-leader" aria-hidden="true" />
        </div>

        <div className="animate-fade-in-up animation-delay-300">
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
        </div>
      </section>
    </>
  );
}
