/**
 * 纸面背景：顶部细点阵。
 * 只保留点阵——个人站点里那两条贯穿全高的竖线在博客的宽版式里很碍眼。
 */
export function GlassBackground() {
  return (
    <div className="glass-bg" aria-hidden="true">
      <div className="glass-bg-dots" />
    </div>
  );
}
