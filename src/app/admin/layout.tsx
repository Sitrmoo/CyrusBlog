import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { logoutAction } from "./actions";
import "./admin.css";

export const metadata: Metadata = {
  title: "后台",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authed = await isAdmin();

  return (
    <div className="admin">
      {authed ? (
        <header className="admin-bar">
          <div className="admin-bar-inner">
            <div className="admin-bar-left">
              <Link href="/admin" className="admin-brand">
                后台
              </Link>
              <Link href="/" className="admin-link" target="_blank">
                看站点 ↗
              </Link>
            </div>
            <form action={logoutAction}>
              <button type="submit" className="admin-ghost">
                退出
              </button>
            </form>
          </div>
        </header>
      ) : null}
      <div className="admin-body">{children}</div>
    </div>
  );
}
