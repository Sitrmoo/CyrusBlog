"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * 玻璃胶囊导航栏。
 *
 * 交互逻辑对齐个人站点（sitrmoo.com）的 GlassNavbar：
 *   - 固定在顶部，滚动超过 20px 时收窄内边距并浮现阴影
 *   - 当前页用一个小圆点标记
 *   - 移动端展开为下拉菜单，路由变化自动收起，展开时锁定页面滚动
 * 只用原生 CSS，不引入 Tailwind / 图标库。
 */

const NAV_LINKS = [
  { label: "首页", href: "/" },
  { label: "归档", href: "/archive" },
  { label: "标签", href: "/tags" },
  { label: "关于", href: "/about" },
];

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 30.697621,64.986117 a 9.9011709,9.8627651 0 0 1 -9.901173,9.86277 9.9011709,9.8627651 0 0 1 -9.901168,-9.86277 9.9011709,9.8627651 0 0 1 9.901168,-9.862763 9.9011709,9.8627651 0 0 1 9.901173,9.862763 z M 90.104628,40.329209 a 9.9011709,9.8627651 0 0 1 -9.901157,9.862764 9.9011709,9.8627651 0 0 1 -9.901169,-9.862764 9.9011709,9.8627651 0 0 1 9.901169,-9.862771 9.9011709,9.8627651 0 0 1 9.901157,9.862771 z M 80.203244,20.603496 A 19.802341,19.725532 0 0 0 60.401087,40.329349 v 9.862673 H 50.50001 v 9.862673 h 9.901077 v 39.451207 h 9.901079 V 60.054695 h 9.901078 A 19.802341,19.725532 0 0 0 100.00592,40.329349 19.802341,19.725532 0 0 0 80.203244,20.603496 Z M 20.796263,0.87814952 V 5.8097409 h 9.90159 V 47.909706 A 19.802341,19.725532 0 0 0 20.796263,45.260432 19.802341,19.725532 0 0 0 0.99410796,64.986287 19.802341,19.725532 0 0 0 20.796263,84.711631 19.802341,19.725532 0 0 0 40.598932,64.986287 V 5.8097409 H 50.50001 V 0.87814952 Z"
      />
    </svg>
  );
}

export function GlassNavbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 路由变化时关闭移动端菜单
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // 移动端菜单打开时锁定页面滚动
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const renderLink = (link: { label: string; href: string }) => (
    <Link
      key={link.href}
      href={link.href}
      className="glass-link"
      data-active={isActive(link.href)}
      onClick={() => setMobileOpen(false)}
    >
      {link.label}
      <span className="glass-link-dot" aria-hidden="true" />
    </Link>
  );

  return (
    <header className="glass-header" data-scrolled={scrolled}>
      <nav className="glass-nav" data-open={mobileOpen} aria-label="主导航">
        <div className="glass-nav-row">
          <Link href="/" className="glass-brand" aria-label="流月 · 博客首页">
            <span className="glass-brand-icon">
              <LogoMark className="glass-brand-mark" />
            </span>
            <span className="glass-brand-sep" aria-hidden="true">
              /
            </span>
            <span className="glass-brand-text">BLOG</span>
          </Link>

          <ul className="glass-links">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>{renderLink(link)}</li>
            ))}
            <li>
              <a href="/rss.xml" className="glass-link">
                RSS
              </a>
            </li>
          </ul>

          <button
            type="button"
            className="glass-menu-btn"
            aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            <span className="glass-menu-icon" data-open={mobileOpen}>
              <svg
                className="glass-menu-open"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg
                className="glass-menu-close"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </span>
          </button>
        </div>

        <div className="glass-mobile" data-open={mobileOpen}>
          <div className="glass-mobile-inner">
            <div className="glass-mobile-list">
              {NAV_LINKS.map((link, index) => (
                <div
                  key={link.href}
                  className="glass-mobile-item"
                  style={{
                    transitionDelay: mobileOpen
                      ? `${index * 40 + 50}ms`
                      : "0ms",
                  }}
                >
                  {renderLink(link)}
                </div>
              ))}
              <div
                className="glass-mobile-item"
                style={{
                  transitionDelay: mobileOpen
                    ? `${NAV_LINKS.length * 40 + 50}ms`
                    : "0ms",
                }}
              >
                <a href="/rss.xml" className="glass-link">
                  RSS
                </a>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
