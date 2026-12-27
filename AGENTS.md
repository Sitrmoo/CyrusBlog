# 项目约定（给 AI 与人看）

这份文件是改代码前的约束清单。它不是风格指南，而是**防止做错决定**。

## Git 相关

- `git commmit`消息要有描述头，并且统一使用英文。

## 技术栈现状（2026-12）

- Next.js 16 App Router（**没有**启用 `cacheComponents`），React 19，TypeScript strict。
- Prisma 7：生成器 `provider = "prisma-client"`，**output 必填**（`src/generated/prisma`），
  连接串在 `prisma.config.ts`，客户端必须传 driver adapter（`@prisma/adapter-pg`）。
- 没有 Tailwind：只有两个手写样式文件 `app/globals.css` 与 `app/admin/admin.css`。
- 没有认证库：口令 + `jose` 签名 cookie。

## 十条硬约束

1. **运行时是 Node，不是 Edge。** 不要给路由加 `export const runtime = "edge"`。
   Prisma、PostCSS、Shiki 都依赖 Node。

2. **线上内容只有一个来源**：`Revision` 中 `kind = PUBLISHED` 且 `isLive = true` 的那一条。
   任何公开查询都不得读取 `kind = DRAFT`。草稿泄漏是设计事故，不是 bug。

3. **不做版本历史。** 每条 Post 固定只有一条 `DRAFT` 和一条 `PUBLISHED`
   （schema 上有 `@@unique([postId, kind])`）。发布时用草稿内容原地覆盖那唯一一条
   `PUBLISHED`，不要新增快照或 `version` 记录。用户明确不需要回滚。

4. **`src/lib` 里除 `db.ts`/`posts.ts` 外不得 import Prisma。**
   客户端组件只能 `import type` 从 `lib/posts` 取类型（否则 Prisma 会被打进浏览器包）。

5. **正文渲染只走 `lib/markdown.ts`。** 后台预览（`/admin/api/preview`）和前台
   `components/prose.tsx` 必须调用同一个 `renderBody`。不要为预览另写一套渲染。

6. **消毒顺序不能调换**：`rehypeSanitize` 必须在 `rehypeSlug` / `rehypePrettyCode` 之前。
   否则代码高亮的 `span` 会被整片剥掉。

7. **自定义 CSS 必须经过 `validateCustomCss`。** 不校验就直接下发等于把 XSS 相邻面
   打开。文章页有意允许它作用于整页（导航、页脚、背景、卡片都在内），但只能在
   该文章页加载；后台预览必须用收进 `.preview-article` 的预览版，
   不能把全局 CSS 直接注入编辑器。外部资源（`@import` / `@font-face` /
   外部 `url()`）继续禁止。

8. **块级指令**：`:::post <slug>`（站内卡片）与 `:::right ... :::`（居右块），
   都独占一行、代码围栏内不生效。加入新指令时同步更新 `splitBlocks` 与
   `scripts/check.ts`。

8.5 **文章 URL 在根路径**（`/[slug]`）。新增顶层静态路由时，必须同步把它加入
   `lib/slug.ts` 的 `RESERVED_SLUGS`，否则同名文章会被静态路由吃掉。

8.6 **文前提示（`preface`）渲染在 `.post-content` 之外**，但文章页全局自定义 CSS
   可以改它；走的是 `renderMarkdown`（已消毒），不要另写一套渲染。

8.7 **动态路由参数要解码。** Next 16 中 page 组件拿到的 params 是 percent-encoded 的
   （`generateMetadata` 里可能已经解码）；统一用 `lib/url.ts` 的 `decodeRouteParam()`。
   文章 slug 查询不区分大小写，地址不是规范 slug 时 308 跳转到规范地址。

9. **不要在 `prisma migrate` 之外改表结构**；迁移不放构建步骤里（并发构建会抢锁）。

10. **读路径要能降级。** 新增公开查询请用 `safeQuery`，数据库挂了应该渲染空状态，
    而不是整页 500。

11. **新增页面一律用 `pageMetadata()`（`lib/og.ts`）生成元数据**，别手写 `openGraph`。
    否则会丢掉 `twitter:*` 或回落图，分享卡片就残了。

## 缓存约定

- 文章页 `revalidate = 3600`，首页 60，标签/归档 300。
- 发布后必须调 `revalidatePost(slug)`（见 `app/admin/actions.ts`），它一次覆盖
  首页、归档、标签、文章页、自定义样式表、RSS、sitemap。
- 任何新页面只要读取已发布内容，就要在 `revalidatePost` 里登记，否则会出现
  「文章更新了但某个页面还是旧的」。

## 验证清单

改完之后至少跑：

```bash
pnpm check      # 卡片切分 / CSS 校验 / Markdown 消毒 / 口令哈希
pnpm typecheck
pnpm build
pnpm verify     # 发布（原地覆盖）/ 校验 的集成测试（需要数据库）
```

如果需要人工确认渲染效果：`pnpm dev` → `/admin` → 打开任意文章 → 右侧预览。

## 已知未做（不要顺手加）

评论、图片上传、全文搜索、多用户、暗色模式、严格 CSP（nonce/SRI）、文章版本历史/回滚。
这些都有明确的接入点，但都不在第一版范围内。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
