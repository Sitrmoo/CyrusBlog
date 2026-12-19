import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Serif_SC } from "next/font/google";
import { DEFAULT_OG_IMAGE, DEFAULT_OG_SIZE } from "@/lib/og";
import { SITE } from "@/lib/site";
import "./globals.css";

/**
 * 字体在构建时下载并自托管（next/font 的行为），
 * 所以读者端完全不会请求 Google——国内访问不依赖任何境外字体 CDN。
 * 组合与个人站点一致：正文 Noto Serif SC，标签/日期用 Geist Mono。
 * preload 关闭：中文子集被切成上百个 unicode-range 片段，预加载它们反而拖慢首屏。
 */
const serif = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  display: "swap",
  preload: false,
  variable: "--font-noto-serif-sc",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s - ${SITE.siteName}`,
  },
  description: SITE.description,
  authors: [{ name: SITE.author }],
  creator: SITE.author,
  keywords: ["流月", "Sitrmoo", "博客", "个人博客"],
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.siteName,
    url: SITE.url,
    title: SITE.title,
    description: SITE.description,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        ...DEFAULT_OG_SIZE,
        alt: SITE.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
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
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon_dark.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="zh-CN"
      className={`${serif.variable} ${geist.variable} ${geistMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
