/**
 * 本地开发用的 Postgres（PGlite，WASM 版），仅在没法跑 Docker 时使用。
 *
 * 生产用 Neon 不需要它。启动后会监听 127.0.0.1:5433，
 * 把 .env 的 DATABASE_URL 指过去即可：
 *   postgresql://postgres:postgres@127.0.0.1:5433/postgres
 *
 * 注意：PGlite 同一时刻只处理一条查询，所以 Prisma 连接池要设为 1
 * （db.ts 里 PG_POOL_MAX 默认为 1）。
 */
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const dataDir = process.env.PGLITE_DATA_DIR ?? ".pgdata";
const port = Number(process.env.PGLITE_PORT ?? 5433);

const db = await PGlite.create({ dataDir });
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1" });
await server.start();

console.log(`PGlite 已在 127.0.0.1:${port} 启动（数据目录 ${dataDir}）`);

async function shutdown() {
  console.log("\n关闭中…");
  await server.stop();
  await db.close();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
