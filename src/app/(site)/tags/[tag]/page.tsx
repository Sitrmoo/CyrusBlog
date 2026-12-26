import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { pageMetadata } from "@/lib/og";
import { listPostsByTag } from "@/lib/posts";
import { decodeRouteParam } from "@/lib/url";

export const revalidate = 300;

type PageProps = { params: Promise<{ tag: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { tag: rawTag } = await params;
  const tag = decodeRouteParam(rawTag);
  return pageMetadata({
    title: `#${tag}`,
    description: `标签 #${tag} 下的全部文章。`,
    path: `/tags/${encodeURIComponent(tag)}`,
  });
}

export default async function TagPage({ params }: PageProps) {
  const { tag: rawTag } = await params;
  const tag = decodeRouteParam(rawTag);
  const posts = await listPostsByTag(tag);

  return (
    <PageShell
      title={`#${tag}`}
      description={`${posts.length} 篇文章`}
      back={{ href: "/tags", label: "全部标签" }}
    >
      {posts.length > 0 ? (
        <PostList posts={posts} />
      ) : (
        <p className="empty-state">这个标签下还没有文章。</p>
      )}
    </PageShell>
  );
}
