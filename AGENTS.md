# AGENTS.md

CyrusBlog 改代码约束。产品与使用说明见 [`README.md`](./README.md)，本文只讲不能做错的事。

## 栈

- Next.js 16.5 App Router（未启用 `cacheComponents`）、React 19、TypeScript strict、Node 运行时。
- Prisma 7.10（`@prisma/adapter-pg`）：生成器 `prisma-client`，output `src/generated/prisma`；
  连接串在 `prisma.config.ts`。
- 无 Tailwind：手写 `src/app/globals.css` + `src/app/admin/admin.css`。
- 无认证库：口令 + `jose` 签名 cookie。包管理 pnpm 10。

## 命令

```bash
pnpm dev          # 开发（先 prisma generate）
pnpm dev:db       # 本地 PGlite 库 127.0.0.1:5433
pnpm check        # 纯逻辑自检
pnpm typecheck
pnpm build
pnpm verify       # 集成测试，需可用数据库
```

改完至少跑 `check` + `typecheck` + `build`，有库时加 `verify`。
人工看渲染：`pnpm dev` → `/admin` → 文章预览。

## 硬约束

1. **Node，不是 Edge。** 禁止 `export const runtime = "edge"`（Prisma/PostCSS/Shiki 依赖 Node）。
2. **公开查询只读线上轨**：`Revision.kind = PUBLISHED AND isLive = true`。读到 `DRAFT`
   即草稿泄漏，是设计事故。
3. **无版本历史。** 每篇固定一条 `DRAFT` + 一条 `PUBLISHED`（`@@unique([postId, kind])`）；
   发布原地覆盖，不新增快照/`version`。
4. **Prisma 边界**：`src/lib` 中仅 `db.ts`/`posts.ts` 可 import Prisma；客户端组件对
   `lib/posts` 只能 `import type`。
5. **正文渲染单入口** `lib/markdown.ts` 的 `renderBody`，前台与后台预览共用；
   文前提示走 `renderMarkdown`，不另写渲染。
6. **消毒顺序**：`rehypeSanitize` 必须在 `rehypeSlug`/`rehypePrettyCode` 之前。
7. **自定义 CSS 必须过 `validateCustomCss`**，禁止外部资源（`@import`/`@font-face`/
   外部 `url()`）。全局版仅在该文章页加载；后台预览用收进 `.preview-article` 的版本，
   不得把全局 CSS 注入编辑器。
8. **块指令** `:::post <slug>`、`:::right ... :::`：独占一行、代码围栏内不生效；
   新增指令同步改 `splitBlocks` 与 `scripts/check.ts`。
9. **文章在根路径** `/[slug]`；新增顶层静态路由必须同步加入 `lib/slug.ts` 的
   `RESERVED_SLUGS`。
10. **路由参数先解码**：用 `lib/url.ts` 的 `decodeRouteParam()`；slug 查询不分大小写，
    非规范大小写 308 跳转规范地址。
11. **表结构只经 `prisma migrate`**；迁移不进构建步骤。
12. **公开读路径可降级**：新查询用 `safeQuery`，库挂时渲染空状态而非 500。
13. **页面元数据用 `pageMetadata()`**（`lib/og.ts`），不手写 `openGraph`。

## 缓存

- `revalidate`：文章页 3600、首页 60、标签/归档 300；`/admin/*` 全动态。
- 发布必须调用 `revalidatePost(slug)`（`app/admin/actions.ts`），覆盖首页、归档、标签、
  文章页、样式表、RSS、sitemap。
- 新增读取已发布内容的页面，必须登记进 `revalidatePost`。

## 边界

- 不要顺手加：评论、图片上传、全文搜索、多用户、暗色模式、严格 CSP（nonce/SRI）、
  版本历史/回滚。
- Commit message 用英文，带描述性标题（如 `feat: ...`、`fix: ...`）。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
