import type { NextConfig } from "next";

/**
 * CSP 说明：
 *
 * 这里用的是 Next 官方文档里「Without Nonces」的静态方案。
 * 没有用 nonce，是因为 nonce 要求每个页面动态渲染，会直接废掉全站的
 * ISR / CDN 缓存和 Vercel 免费额度（每次请求都要跑函数）。
 *
 * 因此 script-src 保留了 'unsafe-inline'——Next 的静态 HTML 里带着
 * 内联的 RSC 数据脚本，没有它页面无法水合。换来的是：
 *   - 来自其他域名的脚本、iframe、object 一律拒绝
 *   - frame-ancestors 'none' 防点击劫持
 *   - base-uri / form-action 防止被注入的 <base> / <form> 劫持
 *   - 图片只允许 https / data / blob，字体只允许站内自托管
 *
 * 如果以后要严格 CSP（去掉 unsafe-inline），需要换成 nonce + 全动态渲染
 * 或开启 Next 的实验性 SRI（hash-based CSP）。
 */
const isDev = process.env.NODE_ENV === "development";

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' https:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  isDev ? "" : "upgrade-insecure-requests",
]
  .filter(Boolean)
  .join("; ");

const nextConfig: NextConfig = {
  // 文章页与自定义样式表都靠 ISR / CDN 缓存承载流量，
  // 函数只负责生成，不负责每次请求。
  poweredByHeader: false,
  images: {
    // 图片托管在外部 CDN 时，这里登记允许的域名。
    remotePatterns: [],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: cspHeader },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
