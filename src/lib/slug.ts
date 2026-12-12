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
