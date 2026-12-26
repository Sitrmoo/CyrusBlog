import { validateCustomCss } from "@/lib/custom-css";
import { getPublishedPost } from "@/lib/posts";
import { isCustomCssGloballyEnabled } from "@/lib/settings";
import { decodeRouteParam } from "@/lib/url";

/**
 * 自定义 CSS 以独立资源下发。
 *
 * 这样做换来三件事：
 *   1. CSP 可以保持 style-src 'self'，不必为内联样式开口子；
 *   2. 样式表可被 CDN 单独缓存，不随 HTML 一起失效；
 *   3. 出问题时只要让这里返回空串，全站立刻恢复干净版式。
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);

  if (!(await isCustomCssGloballyEnabled())) {
    return cssResponse("");
  }

  const post = await getPublishedPost(slug);
  if (!post || !post.cssEnabled) {
    return cssResponse("");
  }

  const result = validateCustomCss(post.customCss);
  return cssResponse(result.ok ? result.scoped : "");
}

function cssResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "content-type": "text/css; charset=utf-8",
      "cache-control":
        "public, max-age=0, s-maxage=300, stale-while-revalidate=3600",
      "x-content-type-options": "nosniff",
    },
  });
}
