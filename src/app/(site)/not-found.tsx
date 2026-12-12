import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell">
      <p className="eyebrow">404</p>
      <h1 className="page-title">这里什么都没有</h1>
      <p className="page-sub">
        也许链接写错了，也许这篇文章被我删掉了。
      </p>
      <p style={{ marginTop: "2rem" }}>
        <Link href="/" className="pill-button">
          回到首页
        </Link>
      </p>
    </div>
  );
}
