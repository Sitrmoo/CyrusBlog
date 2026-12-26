import Link from "next/link";

/**
 * 404 主视觉。
 *
 * 沿用归档页的时间线语言：竖线一直延伸到头，最后一个刻度是空的，
 * 404 就停在那个空刻度旁边。动效刻意做得明显一些（时间线流动、
 * 空刻度扩散、数字漂浮）；系统开启「减少动态效果」时由全局样式统一关掉。
 */
export function NotFoundContent() {
  return (
    <section className="nf" aria-labelledby="nf-title">
      <div className="shell">
        <div className="nf-stage">
          <div className="nf-ambient" aria-hidden="true">
            <span className="dot-pattern nf-dots nf-dots-left" />
            <span className="dot-pattern nf-dots nf-dots-right" />
          </div>

          <div className="nf-hero">
            <div className="nf-timeline" aria-hidden="true">
              <span className="nf-timeline-line" />
              <span className="nf-dot nf-dot-1" />
              <span className="nf-dot nf-dot-2" />
              <span className="nf-dot nf-dot-3" />
              <span className="nf-dot nf-dot-4" />
              <span className="nf-empty">
                <span className="nf-ring" />
                <span className="nf-ring" />
              </span>
            </div>

            <div className="nf-hero-main">
              <p className="nf-kicker">404 · 空刻度</p>
              <div className="nf-code" aria-hidden="true">
                <span className="nf-digit nf-digit-1">4</span>
                <span className="nf-digit nf-digit-2 nf-zero">0</span>
                <span className="nf-digit nf-digit-3">4</span>
              </div>
            </div>
          </div>

          <div className="nf-copy">
            <h1 id="nf-title" className="nf-title">
              这一页，没有落在时间线上。
            </h1>
            <p className="nf-desc">
              也许它从未被写下，也许它只是随流水走远了。
              <br />
              时间还在往前，刻度上却空了一格。
            </p>

            <div className="nf-actions">
              <Link href="/" className="nf-home">
                回到首页
              </Link>
              <Link href="/archive" className="nf-link">
                翻翻归档
              </Link>
              <Link href="/tags" className="nf-link">
                按标签找
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
