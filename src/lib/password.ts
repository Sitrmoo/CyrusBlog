import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/**
 * 口令哈希。刻意不依赖任何框架 API，因为命令行脚本也要用它。
 *
 * 格式：scrypt:<N>:<r>:<p>:<salt base64>:<hash base64>
 *
 * 为什么用冒号而不是常见的 `$` 分隔：Next.js 加载 .env 时会做变量展开，
 * 把 `scrypt$16384$8$1$...` 里的 `$16384`、`$8` 当成环境变量替换成空，
 * 哈希就废了。冒号不会被展开。
 *
 * 为了兼容已经写进 Vercel 环境变量的旧格式，verifyPassword 同时认 `$`。
 */

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number },
) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, 32, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return [
    "scrypt",
    "16384",
    "8",
    "1",
    salt.toString("base64"),
    derived.toString("base64"),
  ].join(":");
}

export async function verifyPassword(
  password: string,
  stored: string | undefined,
): Promise<boolean> {
  if (!stored) return false;

  // 新格式用冒号，旧格式用 `$`。
  const parts = stored.startsWith("scrypt:")
    ? stored.split(":")
    : stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, n, r, p, saltB64, hashB64] = parts;
  try {
    const salt = Buffer.from(saltB64, "base64");
    const expected = Buffer.from(hashB64, "base64");
    const derived = await scryptAsync(password, salt, expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    return (
      derived.length === expected.length && timingSafeEqual(derived, expected)
    );
  } catch {
    return false;
  }
}
