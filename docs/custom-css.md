# 自定义 CSS 参考

这份文档对应当前版本的正文渲染结果。以后改了 Markdown 管线，HTML 结构可能会变；
以文章实际输出的 DOM 为准。

## 作用范围

后台勾选「启用自定义 CSS」后填写的样式，会被服务端校验，并以独立文件
`/<slug>/custom.css` 在**该文章页全局生效**。

因此可以影响：

- 正文 `.post-content`、文章标题、封面、文前提示 `.post-preface`；
- `:::post <slug>` 插入的站内卡片 `.embed-card`；
- 导航 `.glass-header` / `.glass-nav`、页脚 `.site-footer`、
  页面背景 `.glass-bg`，以及 `:root` 里的站点变量。

样式表只在该文章页加载，所以不会影响首页、归档、标签、关于页，
也不会进入后台。后台预览会把同一份样式收进预览区：正文和变量效果
能预览，导航、页脚等文章外元素在预览里不存在，相关选择器不会命中；
`position: fixed / sticky` 在预览里会降级，避免盖住编辑器。

裸写的元素选择器是全局的：`h2 { ... }` 会同时改到文章标题区和正文里的
小节标题。只想改正文时请写 `.post-content h2 { ... }`。旧写法里的
`:scope` 在文章页指向页面根元素，`:scope p` 仍能命中，但范围比以前大。

正文里每个 Markdown 块外面还会包一层**没有 class 的 `<div>`**。所以不要用
`.post-content > h2` 这种直接子元素选择器，用 `.post-content h2` 就行。

> 正文里的原始 HTML 会被渲染管线清洗掉（标签不会输出），所以不能靠
> `<div class="my-class">` 自己加 class / id。你只能改下面列出的既有结构。

## 怎么写

推荐先改 `:root` 变量让整页一起变，再补具体选择器：

```css
:root {
  --bg: #101418;
  --ink: #e8e4da;
  --accent: #d97706;
}

.glass-nav {
  background: rgba(16, 20, 24, 0.72);
}

.site-footer {
  color: var(--ink-muted);
}

.post-content blockquote {
  border-left-color: var(--accent);
}
```

站点默认样式用的是 `.post-content xxx` 这种选择器。只写一个元素选择器
（比如 `p { text-indent: 0; }`）优先级比不过默认样式，可能不生效。
要覆盖默认样式，请用更具体的选择器，或加 `!important`。

### 可用的 CSS 变量

站点 `:root` 里的变量可以直接 `var()`，也可以在自定义 CSS 里重新赋值，让整页一起变：

| 变量 | 含义 |
| --- | --- |
| `--bg` / `--bg-raised` | 页面底色 / 略亮的卡片底色（`#f9f8f6` / `#fdfcfa`） |
| `--ink` | 主文字色（`#211f1c`） |
| `--ink-soft` / `--ink-muted` / `--ink-faint` | 由深到浅的三档文字色 |
| `--line` / `--line-strong` | 细分隔线 / 稍深的边框线 |
| `--accent` | 站点强调色 |
| `--radius` / `--radius-pill` | 圆角（`.625rem`）/ 胶囊圆角 |
| `--space-1` … `--space-6` | 间距（6 / 8 / 12 / 14 / 16 / 24px） |
| `--font-serif` | 正文字体（Noto Serif SC 优先） |
| `--font-sans` | 无衬线字体（Geist 优先） |
| `--font-mono` | 等宽字体（Geist Mono 优先） |
| `--ease` | 站点通用的缓动曲线 |

## 正文里有哪些元素

Markdown 会生成这些 HTML 元素，直接按元素名写选择器即可：

| 元素 | 说明 |
| --- | --- |
| `h1` ~ `h6` | 标题，自动带 `id`（见下面「ID」）。站点默认只给 `h2` ~ `h4` 定了字号 |
| `p` | 段落，默认首行缩进 2em |
| `a` | 链接 |
| `strong` / `em` / `del` | 加粗 / 斜体 / 删除线 |
| `code` | 行内代码 |
| `img` | 图片（Markdown 的 `![alt](url "title")`） |
| `br` | 换行（Markdown 里单个换行也会变成 `<br>`） |
| `blockquote` | 引用块，里面是 `p`；引用里的段落默认不缩进 |
| `ul` / `ol` / `li` | 列表、嵌套列表 |
| `table` / `thead` / `tbody` / `tr` / `th` / `td` | 表格 |
| `hr` | 分隔线 |
| `sup` | 上标，脚注引用会用到 |
| `section` | 脚注区域 |
| `input[type="checkbox"]` | 任务列表的小方框 |

更具体一点：

```html
<div class="post-content">
  <div>                                <!-- Markdown 块的外层包装，无 class -->
    <h2 id="hello-world-第二节">Hello World 第二节</h2>
    <p>正文……</p>
    <ul class="contains-task-list">
      <li class="task-list-item">
        <input type="checkbox" checked disabled> 已完成
      </li>
    </ul>
    <figure data-rehype-pretty-code-figure="">
      <pre tabindex="0" data-language="ts" data-theme="github-light">
        <code data-language="ts">
          <span data-line=""><span style="color:#...">...</span></span>
        </code>
      </pre>
    </figure>
  </div>
  <a class="embed-card" href="/some-post">...</a>  <!-- 站内卡片，可改 -->
  <div class="text-right">                         <!-- :::right 区块 -->
    <p>—— 流月</p>
  </div>
</div>
```

## 类名（class）

正文里由管线生成的 class 不多：

| 选择器 | 出现在哪里 |
| --- | --- |
| `.text-right` | `:::right ... :::` 区块的外层 `div` |
| `.contains-task-list` | 含任务项的 `ul` / `ol` |
| `.task-list-item` | 任务项的 `li` |
| `.footnotes` | 脚注区域的 `section` |
| `.sr-only` | 脚注标题（`h2`），给屏幕阅读器用 |
| `.data-footnote-backref` | 脚注末尾的 `↩` 返回链接 |
| `.post-content` | 正文根节点 |

文章页外壳和卡片的 class 也可以改：

| 选择器 | 出现在哪里 |
| --- | --- |
| `.glass-header` / `.glass-nav` / `.glass-link` | 顶部玻璃导航 |
| `.glass-brand` / `.glass-brand-text` | 导航里的站名 |
| `.glass-bg` / `.glass-bg-dots` | 页面背景 |
| `.site-main` | 页面主体容器 |
| `.article` / `.article-header` / `.article-cover` | 文章容器、标题区、封面 |
| `.post-preface` / `.post-preface-body` | 文前提示 |
| `.embed-card` / `.embed-label` / `.embed-title` / `.embed-excerpt` | `:::post` 站内卡片 |
| `.site-footer` / `.social-btn` | 页脚和社交按钮 |

## ID

- **标题 ID**：`rehype-slug` 根据标题文字生成。规则与 GitHub 类似：小写、空格变 `-`、
  中文保留，重复标题会自动加 `-1`、`-2`。例如：

  ```markdown
  ## Hello World 第二节
  ```

  会得到 `id="hello-world-第二节"`。可用 `h2#hello-world-第二节` 或
  `[id="hello-world-第二节"]` 选中。改标题文字，ID 也会变。

- **脚注 ID**：由管线自动生成，带 `user-content-` 前缀，不适合写死在 CSS 里。
  建议用 `section.footnotes`、`[data-footnote-ref]`、`a.data-footnote-backref`
  这类结构 / 属性选择器。

- **原始 HTML 里的 ID**：Markdown 里的原始 HTML 标签会被清洗掉，所以自己写的
  `id` 不会出现在页面上。

- 正文里没有其它固定 ID。

## 数据属性（也可以当选择器）

除了元素和 class，还可以用这些属性：

| 属性 | 说明 |
| --- | --- |
| `[data-rehype-pretty-code-figure]` | 代码块外层 `figure` |
| `pre[data-language="ts"]` / `code[data-language="ts"]` | 代码语言（来自 ```` ```ts ````） |
| `[data-theme="github-light"]` | 代码高亮主题 |
| `[data-line]` | 代码块里的每一行（`span`） |
| `[data-footnotes]` | 脚注 `section` |
| `[data-footnote-ref]` | 正文里的脚注引用链接 |
| `[data-footnote-backref]` | 脚注末尾的返回链接 |
| `th[align="left"]` / `td[align="right"]` 等 | Markdown 表格的列对齐 |
| `input[type="checkbox"]` | 任务列表复选框 |
| `a[href]` / `img[src]` | 普通链接和图片 |

> 代码高亮**没有** `.shiki` 这样的 class；语言、主题都在 `data-*` 上。
> 每个 token（`span`）的颜色是**行内 style**，普通 CSS 覆盖不了，
> 要改的话需要 `!important`，例如 `.post-content pre span { color: inherit !important; }`。
>
> 站点默认样式把表格单元格统一设成了左对齐。想按 Markdown 里的 `:--` / `--:`
> 对齐，需要自己补：
>
> ```css
> .post-content th[align="right"],
> .post-content td[align="right"] {
>   text-align: right;
> }
> ```

## 限制与校验

填写的内容会先经过 PostCSS 解析和黑名单校验：

- 最多 20,000 个字符。
- 禁止 `@import`、`@font-face`、`@charset`、`@namespace`、`@page`。
- 禁止加载外部资源：`url()` 只允许 `data:` 和 `#` 开头的地址，其它一律拒绝。
  也就是说不能从外部引入字体或图片（正文图片请用 Markdown 的 `![]()`）。
- 禁止 `behavior`、`-moz-binding`、`expression()`、`javascript:`。
- `position: fixed` / `position: sticky` 线上允许；后台预览里会降级，
  避免盖住编辑器。
- `@keyframes` 等动画名字是全局的，注意别和站点已有的撞名。
- `@media`、`@supports`、`:hover`、`::before` / `::after` 都可以正常用。
- 校验失败时样式不会下发，编辑器里会显示具体原因。

自定义 CSS 会以独立文件 `/<slug>/custom.css` 下发。未发布或未启用时的样式不会
出现在线上；想临时关掉全站自定义 CSS，可以用后台底部的「应急开关」。

## 不能做的事

- 影响不到其他页面和后台：样式表只在该文章页加载。
- 不能通过自定义 class / id 扩展结构。
- 不能用 CSS 加载外部图片、字体。
- 不能作为权限控制——后台访问控制仍在服务端。
- 写坏了可以用后台底部的「应急开关」临时关掉全站自定义 CSS。
