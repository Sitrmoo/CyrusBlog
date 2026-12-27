import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Prose } from "@/components/prose";
import { formatDate, readingTime } from "@/lib/format";
import { getPublishedPost, listPublishedSlugs } from "@/lib/posts";
import { socialImage } from "@/lib/og";
import { renderMarkdown } from "@/lib/markdown";
import { SITE } from "@/lib/site";
import { decodeRouteParam } from "@/lib/url";

/**
 * 文章页是静态生成的：构建期预渲染最近 100 篇，
 * 其余按需生成后进入 ISR 缓存；发布时再由 revalidatePath 精准失效。
 * 于是「读到一篇文章」在最常见的路径上不产生任何函数调用。
 */
export const revalidate = 3600;
export const dynamicParams = true;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const posts = await listPublishedSlugs();
  return posts.slice(0, 100).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);
  const post = await getPublishedPost(slug);
  if (!post) return { title: "404" };

  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt;

  // 有封面就用封面，没有就回落到站点通用图。
  const image = socialImage(post.coverImage, title);

  return {
    title,
    description,
    alternates: { canonical: `/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `${SITE.url}/${post.slug}`,
      siteName: SITE.siteName,
      locale: SITE.locale,
      publishedTime: post.publishedAt?.toISOString(),
      tags: post.tags,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      site: SITE.xHandle,
      creator: SITE.xHandle,
      title,
      description,
      images: [image.url],
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  // 大小写不敏感：/PostName 能打开 /postname，但统一跳转到文章真正的 slug，
  // 避免同一个页面出现多个可索引的地址。
  if (slug !== post.slug) {
    permanentRedirect(`/${encodeURIComponent(post.slug)}`);
  }

  const cssHref =
    post.cssEnabled && post.customCss.trim().length > 0
      ? `/${encodeURIComponent(post.slug)}/custom.css`
      : null;

  // 文前提示走同一条 Markdown 管线（含消毒），放在 .post-content 之外；
  // 文章页全局自定义 CSS 可以改它，写样式时注意别让提示失去可读性。
  const prefaceHtml = post.preface.trim()
    ? await renderMarkdown(post.preface)
    : null;

  return (
    <article className="article">
      <Link href="/" className="back-link">
        ← 全部文章
      </Link>

      <header className="article-header animate-fade-in-up">
        {post.coverImage ? (
          // 封面固定 1200:630 比例，原图不符合就居中裁剪（object-fit: cover）。
          // 来自外部图床，用原生 img 避免额外授权配置。
          <figure className="article-cover-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="article-cover" src={post.coverImage} alt="" />
          </figure>
        ) : null}

        <h1>{post.title}</h1>
        <div className="article-meta">
          <time dateTime={post.publishedAt?.toISOString() ?? undefined}>
            {formatDate(post.publishedAt)}
          </time>
          <span className="dot">·</span>
          <span>{readingTime(post.body)} 分钟</span>
          {post.tags.length > 0 ? (
            <>
              <span className="dot">·</span>
              <span>
                {post.tags.map((tag, index) => (
                  <span key={tag}>
                    {index > 0 ? <span> / </span> : null}
                    <Link
                      href={`/tags/${encodeURIComponent(tag)}`}
                      className="tag-link"
                    >
                      {tag}
                    </Link>
                  </span>
                ))}
              </span>
            </>
          ) : null}
        </div>
        <span className="dotted-leader article-leader" aria-hidden="true" />
      </header>

      {cssHref ? (
        <link rel="stylesheet" href={cssHref} precedence="default" />
      ) : null}

      <div className="animate-fade-in-up animation-delay-200">
        {prefaceHtml ? (
          <aside className="post-preface" aria-label="文前提示">
            <p className="post-preface-label">写在前面</p>
            <div
              className="post-preface-body"
              dangerouslySetInnerHTML={{ __html: prefaceHtml }}
            />
          </aside>
        ) : null}

        <Prose source={post.body} />
      </div>
    </article>
  );
}
