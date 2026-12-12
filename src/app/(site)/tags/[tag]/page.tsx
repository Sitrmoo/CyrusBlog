import type { Metadata } from "next";
import Link from "next/link";
import { PostList } from "@/components/post-list";
import { pageMetadata } from "@/lib/og";
import { listPostsByTag } from "@/lib/posts";

export const revalidate = 300;

type PageProps = { params: Promise<{ tag: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { tag } = await params;
  return pageMetadata({
    title: `#${tag}`,
    description: `标签 #${tag} 下的全部文章。`,
    path: `/tags/${encodeURIComponent(tag)}`,
  });
}

export default async function TagPage({ params }: PageProps) {
  const { tag } = await params;
  const posts = await listPostsByTag(tag);

  return (
    <div className="shell">
      <Link href="/tags" className="back-link">
        ← 全部标签
      </Link>
      <p className="eyebrow">Tag / 标签</p>
      <h1 className="page-title">#{tag}</h1>
      <p className="page-sub">{posts.length} 篇文章</p>

      {posts.length > 0 ? (
        <PostList posts={posts} />
      ) : (
        <p className="empty-state">这个标签下还没有文章。</p>
      )}
    </div>
  );
}
