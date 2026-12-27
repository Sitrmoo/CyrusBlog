# CyrusBlog

个人博客。Next.js 16 App Router + React 19 + Prisma 7 / Postgres，部署于 Vercel。
改代码前的约束见 [`AGENTS.md`](./AGENTS.md)。

## 特性

- **双轨内容**：每篇文章一份草稿（工作轨）+ 一份线上版；发布即用草稿原地覆盖线上版，无版本历史、无回滚。
- **Markdown 写作**：GFM、代码高亮（Shiki）、站内文章卡片 `:::post`、居右块 `:::right`、文前提示。
- **每篇自定义 CSS**：经服务端校验后在该文章页全局生效（导航、页脚、背景均可改），不影响其他页面。
- **分享卡片**：`og:*` 与 `twitter:*` 同时输出；有封面用封面，否则用站点通用图。
- **缓存优先**：公开页走 ISR，发布时精准失效；后台全动态。

## 快速开始

需要 Node 与 pnpm 10（`packageManager` 已锁定版本）。

本地零依赖跑起来（内置 WASM Postgres，PGlite，已 seed 演示文章）：

```bash
pnpm install
pnpm dev:db   # 终端 1：本地库 127.0.0.1:5433，数据在 .pgdata/，删掉即重置
pnpm dev      # 终端 2：站点 http://localhost:3000，后台 /admin
```

本地后台口令：`devblog-local`。

接真实数据库（生产用 Neon）：

```bash
cp .env.example .env   # DATABASE_URL 填 Neon pooled 连接串（主机名带 -pooler）
pnpm db:push
pnpm hash-password 你的口令   # 输出的 ADMIN_PASSWORD_HASH 整行写入 .env
# AUTH_SECRET 换成 32 位以上随机串：openssl rand -base64 32
pnpm dev
```

> 必须用 pooled 连接串：Serverless 多实例直连会打满 Postgres 连接数。

常用命令：

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm start` | 开发 / 构建 / 生产启动 |
| `pnpm check` | 纯逻辑自检：卡片切分、CSS 校验、Markdown 消毒、口令哈希 |
| `pnpm typecheck` | TypeScript 检查 |
| `pnpm verify` | 集成测试：发布覆盖与校验（需可用数据库） |
| `pnpm db:push` / `db:migrate` / `db:deploy` / `db:studio` / `db:seed` | 数据库操作 |
| `pnpm hash-password <口令>` | 生成后台口令哈希 |
| `pnpm og` | 重新生成分享通用图 `public/og-default.png` |

## 部署（Vercel）

1. 导入仓库，配置环境变量（Production + Preview）：

   | 变量 | 说明 |
   | --- | --- |
   | `DATABASE_URL` | Neon pooled 连接串 |
   | `AUTH_SECRET` | 32 位以上随机串 |
   | `ADMIN_PASSWORD_HASH` | `pnpm hash-password` 输出 |
   | `NEXT_PUBLIC_SITE_URL` | 正式域名，影响 RSS、sitemap、分享卡片绝对地址 |

2. 首次部署后在本地跑一次 `pnpm db:deploy`。迁移不要放进构建步骤（并发构建抢锁）。
3. 绑域名时 DNS 只解析、不开代理（Cloudflare 亦然），避免代理缓存干扰 ISR 失效。

字体由 `next/font` 构建时下载 Noto Serif SC 并自托管，读者不请求 Google；
构建机需能访问 `fonts.googleapis.com`（Vercel 可以）。

## 写作

### 双轨与发布

编辑只改草稿，线上不动；发布用草稿覆盖线上版并立即生效。每篇固定两条修订记录。

### 地址与文前提示

文章在根路径 `/<slug>`（无 `/posts/` 前缀），样式表在 `/<slug>/custom.css`。
`about`、`archive`、`tags`、`admin`、`api` 等固定路由名是保留 slug，保存/发布时拒绝。

文前提示在编辑器「文前提示（可选）」填写，支持 Markdown，渲染在正文之外，留空不显示。

### 站内文章卡片

独占一行写 `:::post 另一篇文章的-slug`，渲染为引用卡片：标题与摘要实时读取，
目标改名自动跟随，下线则降级为明确提示。段落级元素，不能与文字同排；
代码块内不识别。

### 居右块（落款）

```markdown
:::right
—— 流月
:::
```

起止标记各独占一行，块内写普通 Markdown（段落自动取消首行缩进并靠右）；
不可嵌套 `:::post`，代码块内不生效。漏写结尾 `:::` 会使到文末全部居右。

### 分享卡片

有 `coverImage` 用封面，否则用 `/og-default.png`（首页/归档/标签/关于同此）。
换通用图：`pnpm og` 按站点名重生成，或直接替换 `public/og-default.png`（1200×630）。
给文章做封面：`python scripts/make-og.py --help`。X 会缓存卡片，换封面后需用
Card Validator 重新抓取。

### 自定义 CSS

后台勾选「启用自定义 CSS」后填写。服务端 PostCSS 黑名单校验：禁 `@import`、
`@font-face`、外部 `url()` 与脚本型表达式；通过后仅在该文章页全局生效，
后台预览收进预览区。应急关闭：后台底部开关，或 `custom_css_enabled=false`。
可用选择器与限制见 [`docs/custom-css.md`](./docs/custom-css.md)。

```css
:root { --bg: #101418; --ink: #e8e4da; --accent: #d97706; }
.glass-nav { background: rgba(16, 20, 24, 0.72); }
.post-content blockquote { border-left-color: var(--accent); }
```

## 缓存

| 路由 | 策略 |
| --- | --- |
| `/[slug]` | 静态生成，`revalidate = 3600`，发布时 `revalidatePath` 失效 |
| `/` | `revalidate = 60` |
| `/tags`、`/archive` | `revalidate = 300` |
| `/[slug]/custom.css` | CDN `s-maxage=300`，发布时一并失效 |
| `/admin/*` | 全动态，不缓存 |

发布同时失效首页、归档、标签、文章页、样式表、RSS、sitemap；
失效失败时 `revalidate` 最长一小时内自愈。

## 结构

```
src/app/(site)/        公开站点，[slug] 为文章页
src/app/[slug]/custom.css/  自定义 CSS 资源
src/app/admin/         后台（独立布局与样式）
src/components/        展示组件
src/lib/               数据（posts/db）、渲染（markdown）、CSS 校验、认证、设置
src/generated/prisma/  prisma generate 生成，不入库
prisma/schema.prisma   双轨模型
scripts/               check / verify / hash-password / make-og / seed / dev-db
docs/custom-css.md     自定义 CSS 参考
```
