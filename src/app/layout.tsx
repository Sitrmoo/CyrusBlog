import type { Metadata } from "next";
import { Noto_Serif_SC } from "next/font/google";
import { DEFAULT_OG_IMAGE, DEFAULT_OG_SIZE } from "@/lib/og";
import { SITE } from "@/lib/site";
import "./globals.css";

/**
 * 字体在构建时下载并自托管（next/font 的行为），
 * 所以读者端完全不会请求 Google——国内访问不依赖任何境外字体 CDN。
 * preload 关闭：中文子集被切成上百个 unicode-range 片段，预加载它们反而拖慢首屏。
 */
const serif = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  display: "swap",
  preload: false,
  variable: "--font-noto-serif-sc",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} · ${SITE.latin}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  authors: [{ name: SITE.author }],
  creator: SITE.author,
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    url: SITE.url,
    title: `${SITE.name} · ${SITE.latin}`,
    description: SITE.description,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        ...DEFAULT_OG_SIZE,
        alt: `${SITE.name} · ${SITE.latin}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} · ${SITE.latin}`,
    description: SITE.description,
    images: [DEFAULT_OG_IMAGE],
  },
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className={serif.variable}>
      <body>{children}</body>
    </html>
  );
}
