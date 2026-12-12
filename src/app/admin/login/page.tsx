import { redirect } from "next/navigation";
import { isAdmin, isAuthConfigured } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");

  if (!isAuthConfigured()) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <h1 className="login-title">还差一步</h1>
          <p className="login-sub">
            需要先设置两个环境变量才能登录。
          </p>
          <div className="notice">
            <p style={{ margin: 0 }}>
              1. <code>AUTH_SECRET</code>：随便一串 32 位以上的随机字符。
            </p>
            <p style={{ margin: "0.5rem 0 0" }}>
              2. <code>ADMIN_PASSWORD_HASH</code>：运行{" "}
              <code>pnpm hash-password 你的口令</code> 生成。
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1 className="login-title">流月</h1>
        <p className="login-sub">输入口令进入后台。</p>
        <LoginForm />
      </div>
    </div>
  );
}
