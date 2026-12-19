import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <PageShell
      title="这里什么都没有"
      description="也许链接写错了，也许这篇文章被我删掉了。"
    >
      <p>
        <Link href="/" className="pill-button">
          回到首页
        </Link>
      </p>
    </PageShell>
  );
}
