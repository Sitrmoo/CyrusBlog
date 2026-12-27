# 流月 · CyrusBlog

一个刻意保持小而完整的个人博客：Next.js App Router + Postgres，双轨草稿（线上轨 / 工作轨），
Markdown 正文，站内文章卡片，以及每篇可作用于整页的自定义 CSS。

设计上的取舍写在 [`AGENTS.md`](./AGENTS.md) 里，改代码前值得先看一眼。

---

## 快速开始

```bash
pnpm install
```

### 0. 本机先跑起来（不需要装 Postgres）

仓库里已经配好了一个 WASM 版 Postgres（PGlite），数据也seed好了：

```bash
# 终端 1：起本地库（127.0.0.1:5433）
pnpm dev:db

# 终端 2：起站点
pnpm dev
```

打开 http://localhost:3000 就能看到两篇演示文章；后台在 `/admin`，
本地口令是 `devblog-local`（`.env` 里的哈希就是它）。

`.pgdata/` 是本地库的数据目录，删掉即可重置。

### 1. 换成真正的数据库

在 [Neon](https://neon.com) 建一个免费项目，复制 **Pooled** 连接串（主机名里带 `-pooler`）。

```bash
cp .env.example .env
# 把 DATABASE_URL 换成你的连接串
pnpm db:push
```

> 为什么必须用 pooled 串：Serverless 每个实例都可能开连接，直连串会很快打满
> Postgres 的连接数上限。

### 2. 设置口令

```bash
pnpm hash-password 你的口令
```

把输出的 `ADMIN_PASSWORD_HASH="..."` 整行写进 `.env`，并把 `AUTH_SECRET` 换成
一串 32 位以上的随机字符（`openssl rand -base64 32`）。

### 3. 跑起来

```bash
pnpm dev
```

- 站点：http://localhost:3000
- 后台：http://localhost:3000/admin

### 4. 自检

```bash
pnpm check      # 纯逻辑：卡片切分 / CSS 校验 / Markdown 消毒 / 口令哈希
pnpm typecheck
pnpm build
pnpm verify     # 集成测试：发布（原地覆盖）/ 校验（需要可用的数据库）
```

---

## 部署到 Vercel

1. 推到 GitHub，在 Vercel 导入该仓库。
2. 环境变量（Production + Preview 都要）：

   | 变量 | 说明 |
   | --- | --- |
   | `DATABASE_URL` | Neon **pooled** 连接串 |
   | `AUTH_SECRET` | 32 位以上随机串 |
   | `ADMIN_PASSWORD_HASH` | `pnpm hash-password` 的输出 |
   | `NEXT_PUBLIC_SITE_URL` | `https://你的域名`（影响 RSS、sitemap、绝对链接） |

3. 迁移**不要**放在构建步骤里（并发构建会抢锁）。首次部署后，在本地跑一次：

   ```bash
   pnpm db:deploy
   ```

4. 绑定自定义域名。DNS 建议放在 Cloudflare 但**只解析、不要开代理**——
   代理会叠一层缓存，让 ISR 的失效行为变得难以推理。

> 字体说明：`next/font` 在**构建时**下载 Noto Serif SC 并自托管进产物，
> 读者浏览器不会请求 Google。所以国内访问不依赖任何境外字体 CDN，
> 但构建机需要能连上 `fonts.googleapis.com`（Vercel 构建环境可以）。

---

## 写作

### 双轨是什么

每篇文章有两份内容：

- **工作轨（草稿）**：你在后台看到的、正在改的。自动保存，覆盖它自己。
- **线上轨**：读者看到的那一版。只有一条，发布时被草稿覆盖。

于是：

| 动作 | 效果 |
| --- | --- |
| 编辑 | 只改草稿，线上不动 |
| 发布 | 用草稿内容覆盖线上，立刻生效 |

不保留历史版本，也不支持回滚；数据库里每篇文章固定只有两条修订记录（草稿 + 线上）。

### 文章地址与文前提示

文章在**根路径**：`<slug>`，没有 `/posts/` 前缀；自定义样式表在 `/<slug>/custom.css`。
因为 `/about`、`/archive`、`/tags`、`/admin`、`/api` 等固定路由优先匹配，
这些名字被列为保留 slug，保存或发布时会拒绝。

「文前提示」是写在正文之前的一段话（支持 Markdown），在后台编辑器的
「文前提示（可选）」里填。它渲染在 `.post-content` 之外，但文章页的全局自定义 CSS 可以改它；
留空则不显示。

### 站内文章卡片

在正文里单独一行写：

```
:::post 另一篇文章的-slug
```

渲染成一张引用卡片。卡片是「引用」语义：标题和摘要实时读取，
被引用文章改名后卡片会跟着变；文章下线后卡片降级为一条明确提示，不会留空白。

> 注意：卡片是**段落级**元素，不能和文字同排。代码块里的 `:::post` 不会被识别。

### 文字居右（落款）

想让一段文字（例如落款）居右，用 `:::right` 和 `:::` 包起来，里面照常写 Markdown：

```markdown
:::right
—— 流月
:::
```

`:::right` 和结尾的 `:::` 都要独占一行；块里的段落会自动取消首行缩进并整体靠右。
别忘了写结尾的 `:::`（否则从 `:::right` 到文末都会居右）。块内可以写普通 Markdown，
但不能再嵌套 `:::post` 卡片；代码块里的 `:::right` 不会生效（和卡片指令一样）。

### 分享卡片（OG / X）

规则只有一条：**文章有封面图就用封面图，没有就用站点通用图**。

| 页面 | og:image / twitter:image |
| --- | --- |
| 有 `coverImage` 的文章 | 该封面（绝对地址） |
| 没有封面的文章 | `/og-default.png` |
| 首页 / 归档 / 标签 / 关于 | `/og-default.png` |

`og:*` 与 `twitter:*` 两套同时输出：X 只读 `twitter:*`，Discord、Slack、微信、
Telegram 读 `og:*`。

**换通用图**（1200×630）：

```bash
# 按当前站点名和副标题重新生成
pnpm og

# 或者直接替换这张图
public/og-default.png
```

`pnpm og` 用系统里的 Noto Serif SC 可变字重渲染，和正文同族；也顺手能给文章做封面：

```bash
python scripts/make-og.py --out public/demo-cover.png \
  --label "POST / 文章" --name 生日快乐 --latin "A BIRTHDAY PAGE" \
  --tagline "写于一个需要一点颜色的日子。"
```

> 注意两点：① 卡片图必须是**绝对地址**，所以 `NEXT_PUBLIC_SITE_URL` 在线上
> 一定要写正式域名；② X 会缓存卡片，改了封面之后用
> [Card Validator](https://cards-dev.twitter.com/validator) 重新抓一次才会有变化。

### 自定义 CSS

在后台勾选「启用自定义 CSS」后填写。规则：

- 服务端用 PostCSS 解析后做黑名单校验：禁 `@import`、`@font-face`、
  外部 `url()` 和脚本型表达式。
- 通过校验后在**该文章页全局生效**：正文、标题、文前提示、站内卡片、
  导航、页脚和页面背景都可以改，整页是一个氛围。样式表只在文章页加载，
  不进入首页、归档、标签、关于页或后台；后台预览会把同一份样式收进
  预览区，避免污染编辑器。
- 以 `/<slug>/custom.css` 独立资源下发，CSP 可以保持 `style-src 'self'`。
- 想临时关掉全站自定义 CSS：后台底部「应急开关」，或设 `custom_css_enabled=false`。

**可用的元素、类名、ID、数据属性和限制，见 [docs/custom-css.md](./docs/custom-css.md)。**

推荐先改 `:root` 变量让整页一起变，再补具体选择器：

```css
:root { --bg: #101418; --ink: #e8e4da; --accent: #d97706; }
.glass-nav { background: rgba(16, 20, 24, 0.72); }
.site-footer { color: var(--ink-muted); }
.post-content blockquote { border-left-color: var(--accent); }
```

---

## 缓存策略

| 路由 | 策略 |
| --- | --- |
| `/[slug]` | 静态生成 + `revalidate = 3600`，发布时 `revalidatePath` 精准失效 |
| `/` | `revalidate = 60` |
| `/tags`、`/archive` | `revalidate = 300` |
| `/[slug]/custom.css` | CDN `s-maxage=300`，发布时一并失效 |
| `/admin/*` | 全动态，永不缓存 |

这样设计的意图是：**读者读到的东西几乎都命中 CDN，函数只在内容变化时跑。**

发布时间同时失效：首页、归档、标签、文章页、自定义样式表、RSS、sitemap。
就算某一次失效失败，`revalidate` 也会在最长一小时内自愈。

---

## 项目结构

```
src/
  app/
    (site)/            公开站点（自己的 header/footer），[slug] 即文章页
    [slug]/custom.css/ 自定义 CSS 独立资源
    admin/             后台（同源、独立样式、独立布局）
    rss.xml/ sitemap.ts robots.ts
  components/          展示组件
  lib/
    db.ts              Prisma 单例（惰性；无库时降级为空状态）
    posts.ts           数据访问（线上轨 = PUBLISHED + isLive）
    markdown.ts        渲染管线 + 卡片块切分
    custom-css.ts      校验 + 文章页全局下发 / 预览收束
    auth.ts / password.ts   会话与口令
    settings.ts        键值配置 + 应急开关
  generated/prisma/    由 prisma generate 生成（不入库）
prisma/schema.prisma   双轨模型
scripts/               hash-password / check
```

---

## 已知限制

- **没有评论**。想加建议用 Giscus（GitHub Discussions），零后端。
- **没有图片上传**。封面和正文图片填外链地址（图床 / R2 / Vercel Blob）。
- **搜索未做**。文章量小时先靠标签与归档；需要时再加 Pagefind。
- **登录节流是进程内的**。Serverless 多实例下不是严格安全边界，
  真正的防线是长口令 + scrypt 成本。
- **严格 CSP 尚未做**。当前是静态 CSP（为了保住 ISR，`script-src` / `style-src`
  含 `'unsafe-inline'`），`next.config.ts` 里已配置；要更严格需要 nonce（会变成
  动态渲染）或实验性的 SRI。
- **数据库不可用时页面降级为空状态**而不是报错。这是有意的可用性取舍。
