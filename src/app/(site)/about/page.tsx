import type { Metadata } from "next";
import { pageMetadata } from "@/lib/og";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "关于",
  description: `关于 ${SITE.name}：${SITE.tagline}`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="shell">
      <article className="article">
        <p className="eyebrow">About / 关于</p>
        <h1 className="page-title">{SITE.name}</h1>
        <p className="page-sub">{SITE.latin}</p>

        <div className="post-content" style={{ marginTop: "2.5rem" }}>
          <p>{SITE.tagline}</p>
          <p>
            这里是一个很安静的地方，主要写三件事：写代码时想明白的道理、
            读了之后放不下的东西、以及偶尔出现的、没什么用但很好看的页面。
          </p>
          <p>
            博客是自己搭的：Next.js、Postgres 和一堆手写的 CSS。
            没有评论系统，想找我可以写信。
          </p>
          <p className="mono" style={{ marginTop: "2.5rem" }}>
            {SITE.url.replace(/^https?:\/\//, "")}
          </p>
        </div>
      </article>
    </div>
  );
}
