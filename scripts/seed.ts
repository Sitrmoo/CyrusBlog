/**
 * 本地演示数据。会先删掉同 slug 的旧文章再重建，只用于开发环境。
 * 运行：pnpm db:seed
 */
import { getDb } from "../src/lib/db";

const db = getDb();

type SeedPost = {
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  body: string;
  preface?: string;
  coverImage?: string;
  cssEnabled?: boolean;
  customCss?: string;
  publish: boolean;
  publishedAt?: string;
};

const posts: SeedPost[] = [
  {
    slug: "why-this-blog-exists",
    title: "为什么又写一个博客",
    excerpt:
      "在被信息流喂了几年之后，我想把想清楚的东西放在一个自己说了算的地方。",
    tags: ["随笔"],
    preface:
      "这篇文章写于一个下雨的下午。如果你是在别处看到它的，欢迎来 **blog.sitrmoo.com** 坐坐。",
    publish: true,
    publishedAt: "2026-11-02T10:00:00+08:00",
    body: `写作这件事，最难的不是写，而是**决定写在哪里**。

这些年我在很多地方留下过痕迹：社交平台、笔记软件、评论区。它们最后都变成了同一个结局——找不到了，或者不想找了。

## 我想要的是什么

一个安静的地方，满足三个条件：

- 我能改，而且改完立刻生效；
- 它不会被推荐算法决定谁看得见；
- 十年后它还在，并且我能把内容完整带走。

第三条最难。所以我从一开始就要求：文章必须是纯文本。

> 如果一个平台不让你导出，那它就不是在保存你的写作，而是在保存它的资产。

## 关于技术

选 Next.js 不是因为它时髦，是因为它把「生成一次、缓存起来、内容变了再换」这件事做得足够省心。读者打开一篇文章，最好连一次函数调用都不该发生。

代码块长这样：

\`\`\`ts
export const revalidate = 3600;

// 发布时只需要告诉 Next：这一页旧了
revalidatePath(\`/posts/\${slug}\`);
\`\`\`

## 顺手的推荐

写这篇的时候顺手做了个卡片功能，可以这样引用另一篇文章：

:::post a-birthday-page

这东西看着小，其实是整套设计里最费思量的部分——它决定了「一篇文章」到底是一段文本，还是一个可以嵌入别的东西的结构。

先写这么多吧。`,
  },
  {
    slug: "a-birthday-page",
    title: "给一个生日做的页面",
    excerpt:
      "一篇允许自己不那么克制的文章。用一段小小的 CSS，让它只在今天显得有些高兴。",
    tags: ["随笔", "前端"],
    publish: true,
    publishedAt: "2026-12-01T21:30:00+08:00",
    // 有封面的文章，分享卡片会用它；没有封面的走站点通用图
    coverImage: "/demo-cover.png",
    cssEnabled: true,
    customCss: `/* 只作用于这一篇的正文，到卡片为止 */
h2 {
  color: #b45309;
  letter-spacing: 0.01em;
}

strong {
  background: linear-gradient(transparent 62%, #fde68a 62%);
  font-weight: 900;
}

em {
  font-style: normal;
  color: #b91c1c;
  border-bottom: 1px dashed rgba(185, 28, 28, 0.35);
}

blockquote {
  border-left-color: #f0b429;
  color: #8a6420;
  background: linear-gradient(90deg, rgba(253, 230, 138, 0.22), transparent);
  padding: 0.8em 0 0.8em 1.2em;
}`,
    body: `今天是个**值得单独做一页**的日子。

## 先说结论

祝你生日快乐。真的。

我原本想写一段很正经的年度总结，后来觉得没意思。有些话就该用**暖一点的颜色**说，所以这篇文章开了自定义样式——只有这一篇有，别的地方还是老老实实的黑白。

> 年纪增长这件事，唯一的好处是：你终于开始知道什么值得在意。

## 关于你

- 你笑起来的时候眼睛会先弯，这是一个很难伪造的细节；
- 你总说自己不擅长表达，但你写的东西我每一篇都看了；
- 你比你以为的更有耐心。

这些不是场面话，是<em>真的</em>。

## 今天做什么

没有宏大的计划。吃一碗面，走一段路，把手机放远一点。

蛋糕上要不要插蜡烛，你说了算。我只负责把灯关掉。

生日快乐。`,
  },
  {
    slug: "notes-in-progress",
    title: "一些还没想清楚的事",
    excerpt: "存在草稿箱里，慢慢补。",
    tags: ["片段"],
    publish: false,
    body: `这里是一篇只存在于草稿里的文章。

它不会出现在首页、归档、标签页、RSS 或搜索里，也永远不会被读者看到——
除非我按下发布。

- 草稿是私有的
- 发布是显式的
- 线上是另一条轨`,
  },
];

for (const post of posts) {
  const existing = await db.post.findUnique({ where: { slug: post.slug } });
  if (existing) {
    await db.post.delete({ where: { id: existing.id } });
  }

  const content = {
    title: post.title,
    excerpt: post.excerpt,
    preface: post.preface ?? "",
    body: post.body,
    tags: post.tags,
    coverImage: post.coverImage ?? null,
    customCss: post.customCss ?? "",
    cssEnabled: post.cssEnabled ?? false,
  };

  const created = await db.post.create({
    data: {
      slug: post.slug,
      revisions: {
        create: { kind: "DRAFT", version: 0, ...content },
      },
    },
  });

  if (post.publish) {
    await db.$transaction([
      db.revision.create({
        data: {
          postId: created.id,
          kind: "PUBLISHED",
          version: 1,
          isLive: true,
          ...content,
        },
      }),
      db.post.update({
        where: { id: created.id },
        data: {
          publishedAt: post.publishedAt
            ? new Date(post.publishedAt)
            : new Date(),
        },
      }),
    ]);
  }

  console.log(
    `${post.publish ? "已发布" : "仅草稿"}  ${post.slug}`,
  );
}

await db.$disconnect();
console.log("\n演示数据就绪。");
