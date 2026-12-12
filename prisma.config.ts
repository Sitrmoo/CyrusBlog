// Prisma 7 配置。
// v7 起连接串不再写在 schema 的 datasource 块里，而是集中在这里；
// 生成器的 output 路径是必填的。
//
// 注意：`prisma generate` 会在 CI 的依赖安装阶段被调用，那时 DATABASE_URL
// 往往还不存在。所以这里用条件展开——只有真正要连库的命令
// （db push / migrate / studio）才会带上 datasource，generate 不受影响。
import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
