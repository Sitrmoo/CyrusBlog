import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { isReservedSlug, normalizeSlug } from "@/lib/slug";

/**
 * 发布领域逻辑。
 *
 * 这一层不 import 任何 next/* —— 于是它可以被脚本直接调用做集成测试，
 * Server Action 只负责「鉴权 + 调这里 + 失效缓存」。
 *
 * 不变量（每个函数都必须维持）：
 *   1. 每条 Post 固定只有一条 DRAFT 和一条 PUBLISHED 修订（schema 唯一约束保证）；
 *   2. 草稿是唯一可写的那条修订；
 *   3. 发布时用草稿内容原地覆盖 PUBLISHED，不保留历史版本，也不支持回滚。
 */

export type DraftPayload = {
  title: string;
  slug: string;
  excerpt: string;
  preface: string;
  body: string;
  coverImage: string;
  tags: string[];
  customCss: string;
  cssEnabled: boolean;
  seoTitle: string;
  seoDescription: string;
  /** ISO 字符串；缺省/为 null 时保持原发布日期不变 */
  publishedAt?: string | null;
};

export type SaveResult = {
  ok: boolean;
  error?: string;
  savedAt?: string;
  slug?: string;
};

export type PublishResult = {
  ok: boolean;
  error?: string;
};

const draftSchema = z.object({
  title: z.string().max(200),
  slug: z.string().max(120),
  excerpt: z.string().max(600),
  preface: z.string().max(4000).default(""),
  body: z.string().max(300_000),
  coverImage: z.string().max(2048),
  tags: z.array(z.string().max(40)).max(12),
  customCss: z.string().max(20_000),
  cssEnabled: z.boolean(),
  seoTitle: z.string().max(200),
  seoDescription: z.string().max(400),
  publishedAt: z.string().nullable().optional(),
});

type RevisionContentSource = {
  title: string;
  excerpt: string;
  preface: string;
  body: string;
  coverImage: string | null;
  tags: string[];
  customCss: string;
  cssEnabled: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
};

/** 把一条修订里「内容」相关的字段抽出来，用于覆盖另一条修订。 */
function contentOf(source: RevisionContentSource) {
  return {
    title: source.title,
    excerpt: source.excerpt,
    preface: source.preface,
    body: source.body,
    coverImage: source.coverImage,
    tags: source.tags,
    customCss: source.customCss,
    cssEnabled: source.cssEnabled,
    seoTitle: source.seoTitle,
    seoDescription: source.seoDescription,
  };
}

export async function saveDraftContent(
  db: PrismaClient,
  postId: string,
  input: DraftPayload,
): Promise<SaveResult> {
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "内容格式不合法，未保存。" };
  }
  const data = parsed.data;

  const post = await db.post.findUnique({
    where: { id: postId },
    include: { revisions: { where: { kind: "DRAFT" } } },
  });
  if (!post) return { ok: false, error: "文章不存在。" };

  const draft = post.revisions.at(0);
  if (!draft) return { ok: false, error: "草稿不存在。" };

  const slug = normalizeSlug(data.slug) || post.slug;
  if (isReservedSlug(slug)) {
    return { ok: false, error: `「${slug}」是站点保留路径，换一个 slug。` };
  }

  // 发布日期可改：只有显式提供时才写入，缺省则保持原样。
  let publishedAt: Date | undefined;
  if (data.publishedAt) {
    publishedAt = new Date(data.publishedAt);
    if (Number.isNaN(publishedAt.getTime())) {
      return { ok: false, error: "发布日期不合法。" };
    }
  }

  const clash = await db.post.findFirst({
    where: { slug, NOT: { id: postId } },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, error: `slug「${slug}」已被其他文章占用。` };
  }

  await db.$transaction([
    db.revision.update({
      where: { id: draft.id },
      data: {
        title: data.title,
        excerpt: data.excerpt,
        preface: data.preface,
        body: data.body,
        coverImage: data.coverImage || null,
        tags: data.tags,
        customCss: data.customCss,
        cssEnabled: data.cssEnabled,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
      },
    }),
    db.post.update({
      where: { id: postId },
      data: publishedAt ? { slug, publishedAt } : { slug },
    }),
  ]);

  return { ok: true, savedAt: new Date().toISOString(), slug };
}

export async function publishPost(
  db: PrismaClient,
  postId: string,
): Promise<PublishResult> {
  const post = await db.post.findUnique({
    where: { id: postId },
    include: { revisions: { where: { kind: "DRAFT" } } },
  });
  if (!post) return { ok: false, error: "文章不存在。" };

  const draft = post.revisions.at(0);
  if (!draft) return { ok: false, error: "草稿不存在。" };

  if (isReservedSlug(post.slug)) {
    return { ok: false, error: `「${post.slug}」是站点保留路径，不能发布。` };
  }

  if (!draft.title.trim() || !draft.body.trim()) {
    return { ok: false, error: "标题和正文都不能为空。" };
  }

  const content = contentOf(draft);

  // 只有一条 PUBLISHED：有就原地覆盖，没有才创建。不会产生新版本记录。
  await db.$transaction([
    db.revision.upsert({
      where: { postId_kind: { postId, kind: "PUBLISHED" } },
      update: { ...content, isLive: true },
      create: { postId, kind: "PUBLISHED", isLive: true, ...content },
    }),
    db.post.update({
      where: { id: postId },
      data: { publishedAt: post.publishedAt ?? new Date() },
    }),
  ]);

  return { ok: true };
}
