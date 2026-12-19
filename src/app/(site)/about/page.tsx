import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { pageMetadata } from "@/lib/og";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "关于",
  description: `关于 ${SITE.name}：${SITE.tagline}`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <PageShell title={SITE.name} description={SITE.latin}>
      <div className="post-content about-content">
        <p>{SITE.tagline}</p>
        <p>
          笔者还在学习技术，所以这里更多的是一些生活随笔。
          在有灵感时或许会记录在这里，可能很久才更新一次。
        </p>
        <p>
          偶尔也会写点写代码时想明白的道理、读了之后放不下的东西，
          或者一些没什么用但很好看的页面。
        </p>
        <p>
          博客是自己搭的：Next.js、Postgres 和一堆手写的 CSS。
          没有评论系统，想找我可以写信。
        </p>
        <p className="mono" style={{ marginTop: "2.5rem" }}>
          {SITE.url.replace(/^https?:\/\//, "")}
        </p>
      </div>
    </PageShell>
  );
}
