import assert from "node:assert/strict";
import { validateCustomCss } from "../src/lib/custom-css";
import { renderBody, renderMarkdown, splitBlocks } from "../src/lib/markdown";
import { pageItems } from "../src/lib/pagination";
import { isReservedSlug, normalizeSlug } from "../src/lib/slug";
import { decodeRouteParam } from "../src/lib/url";

/**
 * 纯逻辑冒烟测试：不连数据库、不启 Next。
 * 覆盖三个最容易出静默错误的地方——卡片切分、CSS 校验、Markdown 消毒。
 *
 * 运行：pnpm check
 */

const results: { name: string; ok: boolean; error?: string }[] = [];

async function test(name: string, run: () => void | Promise<void>) {
  try {
    await run();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({
      name,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/* --- 卡片指令 ------------------------------------------------------ */

await test("卡片指令被切成独立块", () => {
  const blocks = splitBlocks("第一段\n\n:::post hello-world\n\n第二段");
  assert.equal(blocks.length, 3);
  assert.equal(blocks[1].type, "post-card");
  if (blocks[1].type === "post-card") {
    assert.equal(blocks[1].slug, "hello-world");
  }
});

await test("代码块里的 :::post 不会被误认成卡片", () => {
  const source = ["```md", ":::post not-a-card", "```"].join("\n");
  const blocks = splitBlocks(source);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, "markdown");
});

await test("围栏结束后卡片指令恢复生效", () => {
  const source = ["```", "code", "```", "", ":::post after-fence"].join("\n");
  const blocks = splitBlocks(source);
  assert.equal(blocks.at(-1)?.type, "post-card");
});

/* --- 居右块 -------------------------------------------------------- */

await test(":::right 块被切成居右块", () => {
  const source = ["前文", "", ":::right", "—— 流月", ":::", "", "后文"].join("\n");
  const blocks = splitBlocks(source);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[1].type, "markdown");
  if (blocks[1].type === "markdown") {
    assert.equal(blocks[1].align, "right");
    assert.equal(blocks[1].source, "—— 流月");
  }
});

await test(":::right 块里的代码围栏不提前结束块", () => {
  const source = [":::right", "落款", "```md", ":::", "```", ":::"].join("\n");
  const blocks = splitBlocks(source);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, "markdown");
  if (blocks[0].type === "markdown") {
    assert.equal(blocks[0].align, "right");
    assert.match(blocks[0].source, /```md/);
    assert.match(blocks[0].source, /落款/);
  }
});

await test("代码块里的 :::right 不会被识别", () => {
  const source = ["```md", ":::right", "x", ":::", "```"].join("\n");
  const blocks = splitBlocks(source);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, "markdown");
  if (blocks[0].type === "markdown") {
    assert.equal(blocks[0].align, undefined);
  }
});

await test("renderBody 保留居右标记", async () => {
  const rendered = await renderBody(":::right\n—— 流月\n:::");
  assert.equal(rendered.length, 1);
  assert.equal(rendered[0].type, "html");
  if (rendered[0].type === "html") {
    assert.equal(rendered[0].align, "right");
    assert.match(rendered[0].html, /—— 流月/);
  }
});

/* --- 自定义 CSS ---------------------------------------------------- */

await test("文章页 CSS 全局下发，不再包进正文作用域", () => {
  const result = validateCustomCss(
    ":root { --accent: red; }\n.glass-nav { color: red; }\n.site-footer { color: blue; }",
  );
  assert.equal(result.ok, true);
  assert.match(result.css, /:root \{ --accent: red; \}/);
  assert.match(result.css, /\.glass-nav \{ color: red; \}/);
  assert.match(result.css, /\.site-footer \{ color: blue; \}/);
  assert.ok(!result.css.includes("@scope"));
});

await test("后台预览 CSS 收进预览区且 :root 改指预览根节点", () => {
  const result = validateCustomCss(":root { --accent: red; }\nh2 { color: red; }");
  assert.equal(result.ok, true);
  assert.match(result.previewCss, /@scope \(\.preview-article\)/);
  assert.match(result.previewCss, /:scope \{ --accent: red; \}/);
  assert.ok(!result.previewCss.includes(":root"));
});

await test("@import 被拒绝", () => {
  const result = validateCustomCss('@import "https://evil.test/x.css";');
  assert.equal(result.ok, false);
  assert.ok(result.problems.some((problem) => problem.includes("@import")));
});

await test("外部 url() 被拒绝", () => {
  const result = validateCustomCss(
    '.post-content h2 { background: url("https://evil.test/beacon.gif"); }',
  );
  assert.equal(result.ok, false);
  assert.ok(result.problems.some((problem) => problem.includes("evil.test")));
});

await test("data: url() 允许", () => {
  const result = validateCustomCss(
    ".x { background: url(data:image/png;base64,AAA); }",
  );
  assert.equal(result.ok, true);
});

await test("position: fixed 线上允许、预览降级为 absolute", () => {
  const result = validateCustomCss(".x { position: fixed; }");
  assert.equal(result.ok, true);
  assert.match(result.css, /position: fixed/);
  assert.match(result.previewCss, /position: absolute/);
});

await test("@keyframes 在预览版里被提到 @scope 之外", () => {
  const result = validateCustomCss(
    "@keyframes pulse { from { opacity: 0 } to { opacity: 1 } }\nh1 { animation: pulse 1s }",
  );
  assert.equal(result.ok, true);
  const [head] = result.previewCss.split("\n");
  assert.match(head, /@keyframes/);
  assert.ok(result.previewCss.indexOf("@scope") > head.indexOf("@keyframes"));
});

await test("空 CSS 返回空串", () => {
  const result = validateCustomCss("   ");
  assert.equal(result.ok, true);
  assert.equal(result.css, "");
  assert.equal(result.previewCss, "");
});

/* --- Markdown 消毒 -------------------------------------------------- */

await test("原始 script 标签被剥掉", async () => {
  const html = await renderMarkdown('<script>alert(1)</script>\n\n正文');
  assert.ok(!html.includes("<script"));
  assert.ok(html.includes("正文"));
});

await test("行内事件属性被剥掉", async () => {
  const html = await renderMarkdown('<a href="/x" onclick="alert(1)">点</a>');
  assert.ok(!html.includes("onclick"));
});

await test("标题生成锚点 id", async () => {
  const html = await renderMarkdown("## 小节标题");
  assert.match(html, /<h2 id="/);
});

/* --- slug ----------------------------------------------------------- */

await test("中文 slug 保留", () => {
  assert.equal(normalizeSlug("我的 第一篇文章"), "我的-第一篇文章");
});

await test("slug 去掉标点", () => {
  assert.equal(normalizeSlug("Hello, World!"), "hello-world");
});

await test("保留路径被识别", () => {
  assert.equal(isReservedSlug("about"), true);
  assert.equal(isReservedSlug("archive"), true);
  assert.equal(isReservedSlug("Tags"), true);
  assert.equal(isReservedSlug("page"), true);
  assert.equal(isReservedSlug("my-post"), false);
});

await test("分页序列：页数少时全部显示", () => {
  assert.deepEqual(pageItems(2, 5), [1, 2, 3, 4, 5]);
});

await test("分页序列：中间用省略号", () => {
  const items = pageItems(5, 12);
  assert.equal(items[0], 1);
  assert.equal(items[items.length - 1], 12);
  assert.ok(items.includes("ellipsis"));
  assert.ok(items.includes(5));
});

await test("分页序列：最后一页不越界", () => {
  const items = pageItems(12, 12);
  assert.equal(items[items.length - 1], 12);
  assert.ok(items.every((item) => item === "ellipsis" || (item >= 1 && item <= 12)));
});

/* --- 路由参数 ------------------------------------------------------ */

await test("路由参数解码：编码与明文都接受", () => {
  assert.equal(decodeRouteParam(encodeURIComponent("随笔")), "随笔");
  assert.equal(decodeRouteParam("随笔"), "随笔");
  assert.equal(decodeRouteParam("postName1"), "postName1");
  assert.equal(decodeRouteParam("100%"), "100%");
  assert.equal(decodeRouteParam(encodeURIComponent("a b/c")), "a b/c");
});

/* --- 口令 ----------------------------------------------------------- */

await test("口令哈希可验证且拒绝错误口令", async () => {
  const { hashPassword, verifyPassword } = await import("../src/lib/password");
  const hash = await hashPassword("correct horse battery");
  assert.ok(hash.startsWith("scrypt:"));
  assert.equal(await verifyPassword("correct horse battery", hash), true);
  assert.equal(await verifyPassword("wrong password", hash), false);
  assert.equal(await verifyPassword("correct horse battery", undefined), false);
  assert.equal(await verifyPassword("x", "not-a-hash"), false);
});

await test("旧格式（$ 分隔）哈希仍可验证", async () => {
  const { verifyPassword } = await import("../src/lib/password");
  const legacy =
    "scrypt$16384$8$1$Gxc8kB7Ifi2BjpGxbn8wEQ==$U5Vl6PXAZoN8lBIn+iBluae9CtO0zNl6SRSiHAQyP94=";
  assert.equal(await verifyPassword("devblog-local", legacy), true);
  assert.equal(await verifyPassword("nope", legacy), false);
});

/* --- 汇总 ----------------------------------------------------------- */

const failed = results.filter((result) => !result.ok);
for (const result of results) {
  console.log(`${result.ok ? "✓" : "✗"} ${result.name}`);
  if (!result.ok) console.log(`    ${result.error}`);
}
console.log("");
console.log(`${results.length - failed.length}/${results.length} 通过`);
process.exit(failed.length === 0 ? 0 : 1);
