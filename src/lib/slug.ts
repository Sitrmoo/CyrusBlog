/**
 * slug 规范化。
 *
 * 保留中日韩字符（URL 里会被百分号编码，但可读、可分享），
 * 其余字符折叠成连字符。不做拼音转换：多音字会把链接搞错。
 */
export function normalizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function slugFromTitle(title: string): string {
  const base = normalizeSlug(title);
  // 纯中文标题在部分场景下会被折叠成空串，给一个稳定的兜底。
  return base || `post-${Date.now().toString(36)}`;
}

export function withSuffix(slug: string, n: number): string {
  return n <= 1 ? slug : `${slug}-${n}`;
}

/**
 * 站点静态路由占用的名字。
 *
 * 文章在根路径 /<slug>，所以如果 slug 撞上 /about、/archive、/tags 这些
 * 固定路由，文章会永远被静态路由抢走（Next 的路由优先级：静态 > 动态）。
 * 这类 slug 在保存和发布时都要拒绝。
 */
export const RESERVED_SLUGS: readonly string[] = [
  "about",
  "archive",
  "tags",
  "page",
  "admin",
  "api",
  "posts",
  "login",
  "logout",
];

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.includes(slug.toLowerCase());
}
