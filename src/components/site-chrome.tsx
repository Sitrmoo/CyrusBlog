import { GlassBackground } from "@/components/glass-background";
import { GlassNavbar } from "@/components/glass-navbar";
import { SiteFooter } from "@/components/site-footer";

/**
 * 站点外壳：纸面背景 + 玻璃导航 + 主体 + 页脚。
 * 普通页面走 (site)/layout.tsx；根 404 也要同一套导航和页脚，所以抽出来共用。
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GlassBackground />
      <GlassNavbar />
      <main className="site-main">{children}</main>
      <SiteFooter />
    </>
  );
}
