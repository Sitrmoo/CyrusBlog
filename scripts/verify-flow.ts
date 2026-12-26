/**
 * 发布流程集成测试（需要可用的 DATABASE_URL）。
 *
 * 验证：
 *   1. 发布后每个 Post 只有一条 DRAFT + 一条 PUBLISHED，且只有一条是线上；
 *   2. 再次发布是原地覆盖 PUBLISHED，不新增版本记录；
 *   3. 未发布时线上内容保持不变；
 *   4. 草稿内容校验、发布日期、保留 slug、级联删除。
 *
 * 运行：pnpm verify
 */
import assert from "node:assert/strict";
import { getDb } from "../src/lib/db";
import { publishPost, saveDraftContent } from "../src/lib/publishing";
import { getPublishedPost } from "../src/lib/posts";

const db = getDb();
const slug = "verify-flow-temp";

async function cleanup() {
  const existing = await db.post.findUnique({ where: { slug } });
  if (existing) await db.post.delete({ where: { id: existing.id } });
}

await cleanup();

const post = await db.post.create({
  data: {
    slug,
    revisions: { create: { kind: "DRAFT", title: "" } },
  },
});

const base = {
  title: "验证用文章",
  slug,
  excerpt: "摘要",
  preface: "文前提示",
  body: "第一版正文",
  coverImage: "",
  tags: ["测试"],
  customCss: "h2 { color: red }",
  cssEnabled: true,
  seoTitle: "",
  seoDescription: "",
  publishedAt: "2026-01-02T12:00:00+08:00",
};

console.log("1) 保存草稿");
const saved = await saveDraftContent(db, post.id, base);
assert.equal(saved.ok, true);

console.log("2) 首次发布");
const first = await publishPost(db, post.id);
assert.equal(first.ok, true);

let revisions = await db.revision.findMany({ where: { postId: post.id } });
let live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(revisions.length, 2, "每条文章只应有草稿 + 线上两条修订");
assert.equal(live.length, 1, "应当只有一条线上修订");
assert.equal(live[0].body, "第一版正文");
assert.equal(live[0].preface, "文前提示", "文前提示随发布写入线上");
const publishedId = live[0].id;

let record = await db.post.findUnique({ where: { id: post.id } });
assert.ok(record?.publishedAt, "publishedAt 应被写入");
assert.equal(
  record?.publishedAt?.toISOString(),
  new Date("2026-01-02T12:00:00+08:00").toISOString(),
  "发布会沿用草稿里设置的日期",
);
const firstPublishedAt = record.publishedAt;

const upperLookup = await getPublishedPost(slug.toUpperCase());
assert.equal(
  upperLookup?.slug,
  slug,
  "slug 查询不区分大小写，并返回数据库里的规范 slug",
);
assert.equal(upperLookup?.body, "第一版正文");

console.log("3) 改草稿但未发布，线上不受影响");
await saveDraftContent(db, post.id, { ...base, body: "第二版正文" });
revisions = await db.revision.findMany({ where: { postId: post.id } });
live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(live.length, 1);
assert.equal(live[0].body, "第一版正文", "线上仍是第一版");
const draft = revisions.find((r) => r.kind === "DRAFT");
assert.equal(draft?.body, "第二版正文");

console.log("4) 再次发布：原地覆盖，不新增记录");
const second = await publishPost(db, post.id);
assert.equal(second.ok, true);
revisions = await db.revision.findMany({ where: { postId: post.id } });
live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(revisions.length, 2, "多次发布后仍然只有两条修订");
assert.equal(revisions.filter((r) => r.kind === "PUBLISHED").length, 1, "只保留一条已发布修订");
assert.equal(live.length, 1);
assert.equal(live[0].id, publishedId, "发布应更新同一条 PUBLISHED，而不是新建");
assert.equal(live[0].body, "第二版正文");
assert.equal(live[0].preface, "文前提示");

console.log("5) 首次发布的时间不被覆盖");
record = await db.post.findUnique({ where: { id: post.id } });
assert.equal(
  record?.publishedAt?.getTime(),
  firstPublishedAt.getTime(),
  "publishedAt 记录首次发布时间",
);

console.log("6) 空标题不允许发布");
await saveDraftContent(db, post.id, { ...base, title: "" });
const rejected = await publishPost(db, post.id);
assert.equal(rejected.ok, false);
record = await db.post.findUnique({ where: { id: post.id } });
const liveAfterReject = await db.revision.findFirst({
  where: { postId: post.id, kind: "PUBLISHED", isLive: true },
});
assert.equal(liveAfterReject?.body, "第二版正文", "发布失败时线上内容不变");

console.log("7) 可以修改发布日期");
await saveDraftContent(db, post.id, {
  ...base,
  publishedAt: "2026-03-04T12:00:00+08:00",
});
const redated = await db.post.findUnique({ where: { id: post.id } });
assert.equal(
  redated?.publishedAt?.toISOString(),
  new Date("2026-03-04T12:00:00+08:00").toISOString(),
);

console.log("8) 保留路径不允许作为 slug");
const reserved = await saveDraftContent(db, post.id, { ...base, slug: "about" });
assert.equal(reserved.ok, false);

console.log("9) 清理");
await db.post.delete({ where: { id: post.id } });
const gone = await db.post.findUnique({ where: { slug } });
assert.equal(gone, null);
assert.equal(
  await db.revision.count({ where: { postId: post.id } }),
  0,
  "删除文章应连带删除修订",
);

await db.$disconnect();
console.log("\n全部通过：发布为原地覆盖、无版本历史，校验与删除均符合预期。");
