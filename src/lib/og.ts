import type { Metadata } from "next";
import { SITE } from "@/lib/site";

/**
 * 社交分享元数据。
 *
 * 规则只有一条：**文章有封面图就用封面图，否则用站点通用图**。
 * 同时输出 og:* 与 twitter:* 两套——X 只读 twitter:*，
 * 其他平台（Discord、Slack、微信、Telegram…）读 og:*。
 *
 * 图片地址保持「相对或绝对」原样即可：layout 里设了 metadataBase，
 * Next 会把 /og-default.png 解析成绝对地址（X 要求绝对地址）。
 */

export const DEFAULT_OG_IMAGE = "/og-default.png";
export const DEFAULT_OG_SIZE = { width: 1200, height: 630 } as const;

export type SocialImage = {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
};

export function socialImage(
  coverImage: string | null | undefined,
  alt: string,
): SocialImage {
  const cover = coverImage?.trim();
  if (cover) {
    // 封面尺寸未知，刻意不填 width/height：
    // 填错会让部分平台的预览裁切变成猜的，留空反而更稳。
    return { url: cover, alt };
  }
  return { url: DEFAULT_OG_IMAGE, ...DEFAULT_OG_SIZE, alt };
}

/** 没有独立封面的页面用这个：标题 + 描述 + 通用图。 */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: SocialImage;
}): Metadata {
  const image = input.image ?? socialImage(null, input.title);
  const url = `${SITE.url}${input.path}`;

  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      type: "website",
      title: input.title,
      description: input.description,
      url,
      siteName: SITE.siteName,
      locale: SITE.locale,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      site: SITE.xHandle,
      creator: SITE.xHandle,
      title: input.title,
      description: input.description,
      images: [image.url],
    },
  };
}
