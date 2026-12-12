import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <span>
          © {new Date().getFullYear()} {SITE.name} · {SITE.author}
        </span>
        <span className="mono">
          写于重庆 · 用 Next.js 与一杯没喝完的茶
        </span>
      </div>
    </footer>
  );
}
