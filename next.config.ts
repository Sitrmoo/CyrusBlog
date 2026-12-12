import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 文章页与自定义样式表都靠 ISR / CDN 缓存承载流量，
  // 函数只负责生成，不负责每次请求。
  poweredByHeader: false,
  images: {
    // 图片托管在外部 CDN 时，这里登记允许的域名。
    remotePatterns: [],
  },
};

export default nextConfig;
