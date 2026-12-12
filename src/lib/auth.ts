import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";

/**
 * 单管理员认证。
 *
 * 没有用户表、没有 OAuth：只有一个口令和一个签名会话。
 * 对一个个人博客，这是正确规模的方案——认证库引入的是
 * 「多用户 / 多身份提供方」的复杂度，而这里只有一个人。
 */

const COOKIE_NAME = "devblog_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export { hashPassword, verifyPassword } from "@/lib/password";

function getSecret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 16) {
    throw new Error("AUTH_SECRET 未配置或过短（至少 16 个字符）");
  }
  return new TextEncoder().encode(value);
}

export async function createSession(): Promise<void> {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET && process.env.ADMIN_PASSWORD_HASH);
}

/* ------------------------------------------------------------------ */
/* 登录失败节流                                                        */
/* ------------------------------------------------------------------ */

/**
 * 进程内计数，只为挡住「同一个实例上的连续猜口令」。
 * Serverless 多实例下它不是严格的安全边界——真正的防线是
 * 长随机口令 + scrypt 的算力成本。这里如实标注，不做过度承诺。
 */
const attempts = new Map<string, { count: number; blockedUntil: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;

export function checkThrottle(key: string): boolean {
  const record = attempts.get(key);
  if (!record) return true;
  return record.blockedUntil <= Date.now();
}

export function recordFailure(key: string): void {
  const now = Date.now();
  const record = attempts.get(key) ?? { count: 0, blockedUntil: 0 };
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS) {
    record.count = 0;
    record.blockedUntil = now + WINDOW_MS;
  }
  attempts.set(key, record);
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}
