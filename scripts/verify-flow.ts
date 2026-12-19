/**
 * 发布流程集成测试（需要可用的 DATABASE_URL）。
 *
 * 验证四条不变量：
 *   1. 发布产生新快照，旧快照不变；
 *   2. 任一时刻最多一条 isLive 的已发布修订；
 *   3. 撤销把线上还回上一版；
 *   4. 空标题不允许发布。
 *
 * 运行：pnpm verify
 */
import assert from "node:assert/strict";
import { getDb } from "../src/lib/db";
import {
  publishPost,
  restoreRevisionToDraft,
  saveDraftContent,
  undoPublish,
} from "../src/lib/publishing";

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
    revisions: { create: { kind: "DRAFT", version: 0, title: "" } },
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
assert.equal(first.version, 1);

let revisions = await db.revision.findMany({ where: { postId: post.id } });
let live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(live.length, 1, "应当只有一条线上修订");
assert.equal(live[0].body, "第一版正文");
assert.equal(live[0].preface, "文前提示", "文前提示随发布写入快照");

let record = await db.post.findUnique({ where: { id: post.id } });
assert.ok(record?.publishedAt, "publishedAt 应被写入");
assert.equal(
  record?.publishedAt?.toISOString(),
  new Date("2026-01-02T12:00:00+08:00").toISOString(),
  "发布会沿用草稿里设置的日期",
);
const firstPublishedAt = record.publishedAt;

console.log("3) 改草稿但未发布，线上不受影响");
await saveDraftContent(db, post.id, { ...base, body: "第二版正文" });
revisions = await db.revision.findMany({ where: { postId: post.id } });
live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(live.length, 1);
assert.equal(live[0].body, "第一版正文", "线上仍是第一版");
const draft = revisions.find((r) => r.kind === "DRAFT");
assert.equal(draft?.body, "第二版正文");

console.log("4) 再次发布，产生 v2 且只保留一条 live");
const second = await publishPost(db, post.id);
assert.equal(second.ok, true);
assert.equal(second.version, 2);
revisions = await db.revision.findMany({ where: { postId: post.id } });
live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(live.length, 1, "发布后仍应只有一条 live");
assert.equal(live[0].version, 2);
assert.equal(live[0].body, "第二版正文");
assert.equal(
  revisions.filter((r) => r.kind === "PUBLISHED").length,
  2,
  "应保留两条已发布快照",
);

console.log("5) 首次发布的时间不被覆盖");
record = await db.post.findUnique({ where: { id: post.id } });
assert.equal(
  record?.publishedAt?.getTime(),
  firstPublishedAt.getTime(),
  "publishedAt 记录首次发布时间",
);

console.log("6) 撤销发布，回到 v1");
const undone = await undoPublish(db, post.id);
assert.equal(undone.ok, true);
assert.equal(undone.version, 1);
revisions = await db.revision.findMany({ where: { postId: post.id } });
live = revisions.filter((r) => r.kind === "PUBLISHED" && r.isLive);
assert.equal(live.length, 1);
assert.equal(live[0].version, 1);
assert.equal(live[0].body, "第一版正文");

console.log("7) 从历史版本恢复到草稿");
const v1 = live[0];
const restored = await restoreRevisionToDraft(db, post.id, v1.id);
assert.equal(restored.ok, true);
const draftAfter =
  (await db.revision.findFirst({ where: { postId: post.id, kind: "DRAFT" } }));
assert.equal(draftAfter?.body, "第一版正文");
assert.equal(draftAfter?.title, "验证用文章");
assert.equal(draftAfter?.preface, "文前提示", "恢复历史版本也带上文前提示");

console.log("8) 空标题不允许发布");
await saveDraftContent(db, post.id, { ...base, title: "" });
const rejected = await publishPost(db, post.id);
assert.equal(rejected.ok, false);

console.log("9) 可以修改发布日期");
await saveDraftContent(db, post.id, {
  ...base,
  publishedAt: "2026-03-04T12:00:00+08:00",
});
const redated = await db.post.findUnique({ where: { id: post.id } });
assert.equal(
  redated?.publishedAt?.toISOString(),
  new Date("2026-03-04T12:00:00+08:00").toISOString(),
);

console.log("10) 保留路径不允许作为 slug");
const reserved = await saveDraftContent(db, post.id, { ...base, slug: "about" });
assert.equal(reserved.ok, false);

console.log("11) 清理");
await db.post.delete({ where: { id: post.id } });
const gone = await db.post.findUnique({ where: { slug } });
assert.equal(gone, null);
assert.equal(
  await db.revision.count({ where: { postId: post.id } }),
  0,
  "删除文章应连带删除修订",
);

await db.$disconnect();
console.log("\n全部通过：发布 / 撤销 / 恢复 / 校验 都符合预期。");
