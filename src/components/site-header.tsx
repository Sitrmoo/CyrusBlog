import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell">
        <Link href="/" className="brand">
          {SITE.name}
          <span className="brand-sub">{SITE.latin}</span>
        </Link>
        <nav className="nav" aria-label="主导航">
          <Link href="/archive">归档</Link>
          <Link href="/tags">标签</Link>
          <Link href="/about">关于</Link>
          <a href="/rss.xml">RSS</a>
        </nav>
      </div>
    </header>
  );
}
