// Prisma 7 配置。
// v7 起连接串不再写在 schema 的 datasource 块里，而是集中在这里；
// 生成器的 output 路径是必填的。
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
