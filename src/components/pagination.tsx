import Link from "next/link";
import { pageItems } from "@/lib/pagination";

/**
 * 分页导航。第一页回到 basePath 本身（首页是 "/"），其余页是
 * `${basePath}/page/N`，这样每一页都能被静态生成 / CDN 缓存。
 */
export function Pagination({
  currentPage,
  totalPages,
  basePath = "/",
}: {
  currentPage: number;
  totalPages: number;
  basePath?: string;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (page: number) => {
    if (page <= 1) return basePath;
    return basePath === "/" ? `/page/${page}` : `${basePath}/page/${page}`;
  };

  const items = pageItems(currentPage, totalPages);

  return (
    <nav className="pagination" aria-label="文章分页">
      {currentPage > 1 ? (
        <Link href={hrefFor(currentPage - 1)} className="pagination-arrow" rel="prev">
          ← 上一页
        </Link>
      ) : (
        <span className="pagination-arrow is-disabled" aria-disabled="true">
          ← 上一页
        </span>
      )}

      <ol className="pagination-pages">
        {items.map((item, index) => (
          <li key={index}>
            {item === "ellipsis" ? (
              <span className="pagination-ellipsis" aria-hidden="true">
                …
              </span>
            ) : (
              <Link
                href={hrefFor(item)}
                className="pagination-page"
                data-active={item === currentPage}
                aria-current={item === currentPage ? "page" : undefined}
              >
                {item}
              </Link>
            )}
          </li>
        ))}
      </ol>

      {currentPage < totalPages ? (
        <Link href={hrefFor(currentPage + 1)} className="pagination-arrow" rel="next">
          下一页 →
        </Link>
      ) : (
        <span className="pagination-arrow is-disabled" aria-disabled="true">
          下一页 →
        </span>
      )}
    </nav>
  );
}
