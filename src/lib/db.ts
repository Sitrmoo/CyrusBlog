import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * 单例 Prisma Client。
 *
 * 这里刻意做成「惰性创建」：没有 DATABASE_URL 时不在模块加载阶段抛错，
 * 这样 `next build` 在未接入数据库的情况下也能通过，站点会渲染成空状态。
 */
const globalForPrisma = globalThis as unknown as {
  __devblogPrisma?: PrismaClient;
};

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return typeof url === "string" && url.trim().length > 0;
}

export function getDb(): PrismaClient {
  if (globalForPrisma.__devblogPrisma) {
    return globalForPrisma.__devblogPrisma;
  }
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL 未配置");
  }

  // 每个 Serverless 实例只留一条连接：Neon 的 pooler 会替我们做真正的复用，
  // 本地 PGlite 也只允许串行查询，所以 1 是两端都安全的取值。
  const adapter = new PrismaPg({
    connectionString,
    max: Number(process.env.PG_POOL_MAX ?? 1),
  });
  const client = new PrismaClient({ adapter });

  // 开发环境下 HMR 会反复导入模块，复用同一个连接池。
  globalForPrisma.__devblogPrisma = client;
  return client;
}

let warned = false;

/**
 * 读路径的兜底包装：数据库不可用时返回 fallback，而不是让整页 500。
 * 个人博客的可用性优先级高于「数据一定是最新的」。
 */
export async function safeQuery<T>(
  run: (db: PrismaClient) => Promise<T>,
  fallback: T,
): Promise<T> {
  if (!isDatabaseConfigured()) return fallback;
  try {
    return await run(getDb());
  } catch (error) {
    if (!warned) {
      warned = true;
      console.warn(
        "[db] 查询失败，页面降级为空状态：",
        error instanceof Error ? error.message : error,
      );
    }
    return fallback;
  }
}
