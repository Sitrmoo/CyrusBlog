import rehypePrettyCode from "rehype-pretty-code";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

/**
 * 正文渲染管线：Markdown -> HTML。
 *
 * 顺序很重要：
 *   sanitize 在前，先把 Markdown 里可能混进来的原始 HTML 洗干净；
 *   slug 与语法高亮在后，它们生成的 id / class 是我们自己产生的，可信。
 * 若把 sanitize 放在最后，代码高亮的 span 会被整片剥掉。
 */

const schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "figure",
    "figcaption",
    "details",
    "summary",
    "kbd",
    "mark",
    "del",
    "ins",
    "time",
  ],
  attributes: {
    ...defaultSchema.attributes,
    // 语法高亮依赖 class，站点样式也依赖 class
    "*": [...(defaultSchema.attributes?.["*"] ?? []), "className"],
    a: [...(defaultSchema.attributes?.a ?? []), "target", "rel", "title"],
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      "loading",
      "decoding",
      "width",
      "height",
      "srcSet",
      "sizes",
    ],
    code: [...(defaultSchema.attributes?.code ?? []), "className"],
    pre: [...(defaultSchema.attributes?.pre ?? []), "className", "tabIndex"],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
};

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkBreaks)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeSanitize, schema)
  .use(rehypeSlug)
  .use(rehypePrettyCode, { theme: "github-light", keepBackground: false })
  .use(rehypeStringify, { allowDangerousHtml: true });

export async function renderMarkdown(source: string): Promise<string> {
  const file = await processor.process(source);
  return String(file);
}

/* ------------------------------------------------------------------ */
/* 文章卡片指令                                                        */
/* ------------------------------------------------------------------ */

export type MarkdownBlock =
  | { type: "markdown"; source: string; align?: "right" }
  | { type: "post-card"; slug: string };

/**
 * 块级指令（必须独占一行，代码围栏里不生效）：
 *   :::post <slug>   一张站内文章卡片
 *   :::right ... ::: 一块居右的 Markdown（写落款用）
 *
 * 之所以在「块」这一层切分、而不是写 remark 插件：
 *   - 卡片是段落级元素，本来就该和正文并列；
 *   - 不进入 Markdown 的语法树，sanitize 就不会把它当不可信 HTML 处理；
 *   - 代码块里的 `:::post` / `:::right` 不会被误触发（见下面的围栏状态）。
 */
const CARD_DIRECTIVE = /^\s{0,3}:::\s*post\s+(\S+)\s*$/i;
const RIGHT_DIRECTIVE = /^\s{0,3}:::\s*right\s*$/i;
const BLOCK_CLOSE = /^\s{0,3}:::\s*$/;
const FENCE = /^\s{0,3}(`{3,}|~{3,})/;

function trimBlock(lines: string[]): string {
  return lines.join("\n").replace(/^\n+|\n+$/g, "");
}

export function splitBlocks(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let buffer: string[] = [];
  let fence: string | null = null;
  // 正在收集一块 :::right 的内容；null 表示不在居右块里。
  let right: string[] | null = null;

  const flushMarkdown = () => {
    const text = trimBlock(buffer);
    if (text.trim().length > 0) {
      blocks.push({ type: "markdown", source: text });
    }
    buffer = [];
  };

  const flushRight = () => {
    if (right === null) return;
    const text = trimBlock(right);
    if (text.trim().length > 0) {
      blocks.push({ type: "markdown", source: text, align: "right" });
    }
    right = null;
  };

  for (const line of lines) {
    const fenceMatch = line.match(FENCE);
    if (fenceMatch) {
      const marker = fenceMatch[1].charAt(0);
      if (fence === null) fence = marker;
      else if (fence === marker) fence = null;
      (right ?? buffer).push(line);
      continue;
    }

    if (fence === null) {
      if (right === null) {
        const card = line.match(CARD_DIRECTIVE);
        if (card) {
          flushMarkdown();
          blocks.push({ type: "post-card", slug: card[1] });
          continue;
        }

        if (RIGHT_DIRECTIVE.test(line)) {
          flushMarkdown();
          right = [];
          continue;
        }
      } else if (BLOCK_CLOSE.test(line)) {
        flushRight();
        continue;
      }
    }

    (right ?? buffer).push(line);
  }

  // 没写结束的 ::: 时，把剩余内容也当作居右块，避免悄悄丢内容。
  flushRight();
  flushMarkdown();
  return blocks;
}

/** 渲染整篇文章为「HTML 片段 + 卡片引用」的有序数组。 */
export async function renderBody(source: string) {
  const blocks = splitBlocks(source);
  const rendered = await Promise.all(
    blocks.map(async (block) =>
      block.type === "markdown"
        ? {
            type: "html" as const,
            html: await renderMarkdown(block.source),
            align: block.align,
          }
        : { type: "post-card" as const, slug: block.slug },
    ),
  );
  return rendered;
}

export type RenderedBlock = Awaited<ReturnType<typeof renderBody>>[number];
