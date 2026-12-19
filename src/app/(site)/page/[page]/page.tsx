import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostIndex } from "@/components/post-index";
import { pageMetadata } from "@/lib/og";
import {
  POSTS_PER_PAGE,
  countPublishedPosts,
  listPublishedPosts,
} from "@/lib/posts";

export const revalidate = 60;
export const dynamicParams = true;

type PageProps = { params: Promise<{ page: string }> };

/** 第 2 页起静态生成；后续新文章会通过 revalidate 更新。 */
export async function generateStaticParams() {
  const total = await countPublishedPosts();
  const totalPages = Math.max(1, Math.ceil(total / POSTS_PER_PAGE));
  return Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => ({
    page: String(index + 2),
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { page } = await params;
  return pageMetadata({
    title: `第 ${page} 页`,
    description: "文章列表。",
    path: `/page/${page}`,
  });
}

export default async function PaginatedHomePage({ params }: PageProps) {
  const { page: rawPage } = await params;
  const page = Number(rawPage);

  if (!Number.isInteger(page) || page < 2) notFound();

  const [posts, total] = await Promise.all([
    listPublishedPosts(POSTS_PER_PAGE, (page - 1) * POSTS_PER_PAGE),
    countPublishedPosts(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / POSTS_PER_PAGE));

  if (page > totalPages) notFound();

  return <PostIndex posts={posts} currentPage={page} totalPages={totalPages} />;
}
