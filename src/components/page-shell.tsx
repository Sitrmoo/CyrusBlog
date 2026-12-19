import Link from "next/link";

/**
 * 内页外壳，对齐个人站点 components/page-shell.tsx：
 * 大号衬线标题 + 一行说明 + 虚线分隔 + 入场动画。
 */
export function PageShell({
  title,
  description,
  back,
  children,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <section className="page-shell">
      <div className="shell">
        <div className="page-shell-head animate-fade-in-up">
          {back ? (
            <Link href={back.href} className="back-link">
              ← {back.label}
            </Link>
          ) : null}
          <h1 className="page-title">{title}</h1>
          {description ? <p className="page-desc">{description}</p> : null}
          <span
            className="dotted-leader page-shell-leader"
            aria-hidden="true"
          />
        </div>

        <div className="animate-fade-in-up animation-delay-200">
          {children}
        </div>
      </div>
    </section>
  );
}
