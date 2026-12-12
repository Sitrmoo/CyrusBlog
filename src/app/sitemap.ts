import type { MetadataRoute } from "next";
import { listPublishedSlugs, listTags } from "@/lib/posts";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, tags] = await Promise.all([
    listPublishedSlugs(),
    listTags(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = [
    { url: SITE.url, changeFrequency: "daily", priority: 1 },
    { url: `${SITE.url}/archive`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE.url}/tags`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE.url}/about`, changeFrequency: "monthly", priority: 0.4 },
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE.url}/posts/${encodeURIComponent(post.slug)}`,
    lastModified: post.publishedAt,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const tagEntries: MetadataRoute.Sitemap = tags.map((entry) => ({
    url: `${SITE.url}/tags/${encodeURIComponent(entry.tag)}`,
    changeFrequency: "weekly",
    priority: 0.3,
  }));

  return [...staticEntries, ...postEntries, ...tagEntries];
}
