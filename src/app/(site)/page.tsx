import { PostIndex } from "@/components/post-index";
import {
  POSTS_PER_PAGE,
  countPublishedPosts,
  listPublishedPosts,
} from "@/lib/posts";
import { SITE } from "@/lib/site";

export const revalidate = 60;

export default async function HomePage() {
  const [posts, total] = await Promise.all([
    listPublishedPosts(POSTS_PER_PAGE),
    countPublishedPosts(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / POSTS_PER_PAGE));

  return (
    <>
      <section className="blog-hero">
        <div className="shell">
          <div className="blog-hero-inner animate-fade-in-up">
            <div
              className="dot-pattern blog-hero-dots is-left"
              aria-hidden="true"
            />
            <div
              className="dot-pattern blog-hero-dots is-right"
              aria-hidden="true"
            />
            <h1 className="blog-hero-title">{SITE.name}</h1>
            <p className="blog-hero-sub">{SITE.subtitle}</p>
          </div>
        </div>
      </section>

      <PostIndex posts={posts} currentPage={1} totalPages={totalPages} />
    </>
  );
}
