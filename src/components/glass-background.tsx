/**
 * 纸面背景：两侧细线框（大屏可见）+ 顶部点阵。
 * 和导航栏一起对齐个人站点的玻璃质感，但刻意压得很低，别抢正文。
 */
export function GlassBackground() {
  return (
    <div className="glass-bg" aria-hidden="true">
      <div className="glass-bg-lines">
        <span />
        <span />
      </div>
      <div className="glass-bg-dots" />
    </div>
  );
}
