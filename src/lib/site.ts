/** 去掉结尾多余的斜杠，避免拼出 //posts 这种地址。 */
function normalizeUrl(value: string): string {
  return value.replace(/\/+$/, "");
}

export const SITE = {
  name: "流月",
  latin: "Cyrus Luo",
  siteName: "流月的博客",
  title: "流月的博客 - 且行且记，不负光阴",
  subtitle: "且行且记，不负光阴",
  tagline: "来自重庆的高中生，Vibe Coder。",
  description:
    "流月的博客, 记录所思所想。",
  url: normalizeUrl(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://blog.sitrmoo.com",
  ),
  locale: "zh-CN",
  author: "Cyrus Luo",
  xHandle: "@sitrmoo",
} as const;
