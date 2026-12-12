import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { formatCompactDate } from "@/lib/format";
import { listAdminPosts } from "@/lib/posts";
import { isCustomCssGloballyEnabled } from "@/lib/settings";
import { createPostAction, toggleCustomCssAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();

  if (!isDatabaseConfigured()) {
    return (
      <div className="admin-page">
        <h1 className="admin-title">还没连上数据库</h1>
        <p className="admin-sub">
          把 Neon 的 pooled 连接串写进 <code>.env</code> 的{" "}
          <code>DATABASE_URL</code>，然后执行：
        </p>
        <pre
          style={{
            background: "rgba(33,31,28,.04)",
            padding: "1rem",
            borderRadius: "0.625rem",
            fontSize: "0.8125rem",
            overflowX: "auto",
          }}
        >
          pnpm db:push
        </pre>
      </div>
    );
  }

  let posts: Awaited<ReturnType<typeof listAdminPosts>> = [];
  let failure: string | null = null;
  try {
    posts = await listAdminPosts();
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  }

  const cssEnabled = await isCustomCssGloballyEnabled();
  const published = posts.filter((post) => post.liveVersion !== null).length;
  const drafts = posts.length - published;

  return (
    <div className="admin-page">
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "1rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 className="admin-title">文章</h1>
          <p className="admin-sub" style={{ marginBottom: 0 }}>
            {posts.length} 篇 · 线上 {published} 篇 · 草稿 {drafts} 篇
          </p>
        </div>

        <form action={createPostAction}>
          <button type="submit" className="btn btn-primary">
            新文章
          </button>
        </form>
      </div>

      {failure ? (
        <p className="notice notice-error" style={{ marginBottom: "1rem" }}>
          读取失败：{failure}
        </p>
      ) : null}

      {posts.length === 0 ? (
        <p className="notice">
          还没有文章。点右上角「新文章」开始写第一篇。
        </p>
      ) : (
        <div className="post-rows">
          {posts.map((post) => (
            <div key={post.id} className="post-row">
              <div>
                <p className="post-row-title">
                  <Link href={`/admin/posts/${post.id}`}>{post.title}</Link>
                </p>
                <p className="post-row-meta">
                  <span>/{post.slug}</span>
                  <span>
                    {post.liveVersion === null
                      ? "未发布"
                      : `线上 v${post.liveVersion}`}
                  </span>
                  {post.isDirty && post.liveVersion !== null ? (
                    <span style={{ color: "#8a6420" }}>有未发布的修改</span>
                  ) : null}
                  <span>更新于 {formatCompactDate(post.updatedAt)}</span>
                </p>
              </div>
              <div className="post-row-actions">
                {post.liveVersion !== null ? (
                  <Link
                    href={`/posts/${encodeURIComponent(post.slug)}`}
                    className="btn btn-sm"
                    target="_blank"
                  >
                    看线上
                  </Link>
                ) : null}
                <Link href={`/admin/posts/${post.id}`} className="btn btn-sm">
                  编辑
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <section style={{ marginTop: "3.5rem" }}>
        <h2
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.6875rem",
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "var(--ink-muted)",
            margin: "0 0 0.75rem",
          }}
        >
          应急开关
        </h2>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexWrap: "wrap",
            padding: "0.9rem 1rem",
            border: "1px solid var(--line)",
            borderRadius: "0.625rem",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--ink-soft)" }}>
            全站自定义 CSS 当前
            <strong> {cssEnabled ? "已启用" : "已关闭"}</strong>
            。关闭后所有文章恢复默认版式，文章数据不受影响。
          </p>
          <form action={toggleCustomCssAction}>
            <input
              type="hidden"
              name="enabled"
              value={String(!cssEnabled)}
            />
            <button type="submit" className="btn btn-sm">
              {cssEnabled ? "全部关闭" : "重新启用"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
