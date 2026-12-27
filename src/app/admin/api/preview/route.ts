import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { validateCustomCss } from "@/lib/custom-css";
import { renderBody, renderMarkdown } from "@/lib/markdown";
import { getCardData } from "@/lib/posts";
import type { PreviewBlock, PreviewResponse } from "../../types";

/**
 * 后台预览。
 *
 * 关键点是「同构」：这里调用的 renderBody / renderMarkdown 与前台文章页是
 * 同一个函数，卡片也是同一份数据。预览不是另做一套简化渲染，而是同一条管线。
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: {
    body?: string;
    preface?: string;
    customCss?: string;
    cssEnabled?: boolean;
  };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const blocks: PreviewBlock[] = [];
  const rendered = await renderBody(payload.body ?? "");

  for (const block of rendered) {
    if (block.type === "html") {
      blocks.push({ kind: "html", html: block.html, align: block.align });
    } else {
      blocks.push({ kind: "card", data: await getCardData(block.slug) });
    }
  }

  const css = payload.cssEnabled
    ? validateCustomCss(payload.customCss ?? "")
    : { ok: true, css: "", previewCss: "", problems: [] as string[] };

  const preface = payload.preface?.trim() ?? "";
  const response: PreviewResponse = {
    blocks,
    prefaceHtml: preface ? await renderMarkdown(preface) : "",
    previewCss: css.previewCss,
    cssProblems: css.problems,
  };

  return NextResponse.json(response, {
    headers: { "cache-control": "no-store" },
  });
}
