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
 *   1. 一条 Post 最多只有一条 isLive=true 的 PUBLISHED 修订；
 *   2. 已发布的修订是只读快照，永不原地修改；
 *   3. 草稿是唯一可写的那条修订。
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
  version?: number | null;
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

function collectContent(
  source: {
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
  },
  postId: string,
  extra: { kind: "DRAFT" | "PUBLISHED"; version: number; isLive?: boolean },
) {
  return {
    postId,
    kind: extra.kind,
    version: extra.version,
    isLive: extra.isLive ?? false,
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
    include: { revisions: true },
  });
  if (!post) return { ok: false, error: "文章不存在。" };

  const draft = post.revisions.find((revision) => revision.kind === "DRAFT");
  if (!draft) return { ok: false, error: "草稿不存在。" };

  if (isReservedSlug(post.slug)) {
    return { ok: false, error: `「${post.slug}」是站点保留路径，不能发布。` };
  }

  if (!draft.title.trim() || !draft.body.trim()) {
    return { ok: false, error: "标题和正文都不能为空。" };
  }

  const nextVersion =
    post.revisions
      .filter((revision) => revision.kind === "PUBLISHED")
      .reduce((max, revision) => Math.max(max, revision.version), 0) + 1;

  await db.$transaction([
    db.revision.updateMany({
      where: { postId, kind: "PUBLISHED" },
      data: { isLive: false },
    }),
    db.revision.create({
      data: collectContent(draft, postId, {
        kind: "PUBLISHED",
        version: nextVersion,
        isLive: true,
      }),
    }),
    db.post.update({
      where: { id: postId },
      data: { publishedAt: post.publishedAt ?? new Date() },
    }),
  ]);

  return { ok: true, version: nextVersion };
}

/** 撤销：把「线上」这一票还给上一版；没有上一版就等于下线。 */
export async function undoPublish(
  db: PrismaClient,
  postId: string,
): Promise<PublishResult> {
  const post = await db.post.findUnique({
    where: { id: postId },
    include: {
      revisions: {
        where: { kind: "PUBLISHED" },
        orderBy: { version: "desc" },
      },
    },
  });
  if (!post) return { ok: false, error: "文章不存在。" };

  const live = post.revisions.find((revision) => revision.isLive);
  if (!live) return { ok: false, error: "当前没有线上版本。" };

  const previous = post.revisions.find(
    (revision) => revision.version < live.version,
  );

  await db.$transaction([
    db.revision.update({
      where: { id: live.id },
      data: { isLive: false },
    }),
    ...(previous
      ? [
          db.revision.update({
            where: { id: previous.id },
            data: { isLive: true },
          }),
        ]
      : []),
  ]);

  return { ok: true, version: previous?.version ?? null };
}

/** 把历史快照复制回草稿。线上不受影响，仍需再发布。 */
export async function restoreRevisionToDraft(
  db: PrismaClient,
  postId: string,
  revisionId: string,
): Promise<SaveResult> {
  const revision = await db.revision.findFirst({
    where: { id: revisionId, postId },
  });
  if (!revision) return { ok: false, error: "版本不存在。" };

  const draft = await db.revision.findFirst({
    where: { postId, kind: "DRAFT" },
  });
  if (!draft) return { ok: false, error: "草稿不存在。" };

  await db.revision.update({
    where: { id: draft.id },
    data: {
      title: revision.title,
      excerpt: revision.excerpt,
      preface: revision.preface,
      body: revision.body,
      coverImage: revision.coverImage,
      tags: revision.tags,
      customCss: revision.customCss,
      cssEnabled: revision.cssEnabled,
      seoTitle: revision.seoTitle,
      seoDescription: revision.seoDescription,
    },
  });

  return { ok: true, savedAt: new Date().toISOString() };
}
