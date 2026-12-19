import { getDb, safeQuery } from "@/lib/db";

/**
 * 公开读路径。
 *
 * 所有查询都建立在同一个事实上：线上正在服务的那一版，是
 * kind=PUBLISHED 且 isLive=true 的那条 Revision。草稿永远不会被读到，
 * 所以「草稿泄漏到线上」在结构上就不可能发生。
 */

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  coverImage: string | null;
  publishedAt: Date | null;
  version: number;
};

export type PostDetail = PostSummary & {
  body: string;
  preface: string;
  customCss: string;
  cssEnabled: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
};

const summarySelect = {
  id: true,
  title: true,
  excerpt: true,
  tags: true,
  coverImage: true,
  version: true,
  post: { select: { slug: true, publishedAt: true } },
} as const;

function toSummary(row: {
  id: string;
  title: string;
  excerpt: string;
  tags: string[];
  coverImage: string | null;
  version: number;
  post: { slug: string; publishedAt: Date | null };
}): PostSummary {
  return {
    id: row.id,
    slug: row.post.slug,
    title: row.title,
    excerpt: row.excerpt,
    tags: row.tags,
    coverImage: row.coverImage,
    publishedAt: row.post.publishedAt,
    version: row.version,
  };
}

/** 首页每页展示的文章数。 */
export const POSTS_PER_PAGE = 10;

export async function listPublishedPosts(
  limit = 60,
  offset = 0,
): Promise<PostSummary[]> {
  return safeQuery(async (db) => {
    const rows = await db.revision.findMany({
      where: { kind: "PUBLISHED", isLive: true },
      orderBy: [{ post: { publishedAt: "desc" } }, { createdAt: "desc" }],
      take: limit,
      skip: offset,
      select: summarySelect,
    });
    return rows.map(toSummary);
  }, []);
}

export async function countPublishedPosts(): Promise<number> {
  return safeQuery(async (db) => {
    return db.revision.count({ where: { kind: "PUBLISHED", isLive: true } });
  }, 0);
}

export async function getPublishedPost(
  slug: string,
): Promise<PostDetail | null> {
  return safeQuery(async (db) => {
    const post = await db.post.findUnique({
      where: { slug },
      select: {
        publishedAt: true,
        revisions: {
          where: { kind: "PUBLISHED", isLive: true },
          take: 1,
          select: {
            id: true,
            title: true,
            excerpt: true,
            preface: true,
            tags: true,
            coverImage: true,
            version: true,
            body: true,
            customCss: true,
            cssEnabled: true,
            seoTitle: true,
            seoDescription: true,
          },
        },
      },
    });

    const revision = post?.revisions.at(0);
    if (!post || !revision) return null;

    return {
      id: revision.id,
      slug,
      title: revision.title,
      excerpt: revision.excerpt,
      tags: revision.tags,
      coverImage: revision.coverImage,
      publishedAt: post.publishedAt,
      version: revision.version,
      body: revision.body,
      preface: revision.preface,
      customCss: revision.customCss,
      cssEnabled: revision.cssEnabled,
      seoTitle: revision.seoTitle,
      seoDescription: revision.seoDescription,
    };
  }, null);
}

export async function listPublishedSlugs(): Promise<
  { slug: string; publishedAt: Date }[]
> {
  return safeQuery(async (db) => {
    const rows = await db.post.findMany({
      where: { revisions: { some: { kind: "PUBLISHED", isLive: true } } },
      select: { slug: true, publishedAt: true },
      orderBy: { publishedAt: "desc" },
    });
    return rows.filter(
      (row): row is { slug: string; publishedAt: Date } =>
        row.publishedAt !== null,
    );
  }, []);
}

export async function listTags(): Promise<{ tag: string; count: number }[]> {
  return safeQuery(async (db) => {
    const rows = await db.revision.findMany({
      where: { kind: "PUBLISHED", isLive: true },
      select: { tags: true },
    });

    const counts = new Map<string, number>();
    for (const row of rows) {
      for (const tag of row.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
      .map(([tag, count]) => ({ tag, count }));
  }, []);
}

export async function listPostsByTag(tag: string): Promise<PostSummary[]> {
  return safeQuery(async (db) => {
    const rows = await db.revision.findMany({
      where: { kind: "PUBLISHED", isLive: true, tags: { has: tag } },
      orderBy: [{ post: { publishedAt: "desc" } }],
      select: summarySelect,
    });
    return rows.map(toSummary);
  }, []);
}

/* ------------------------------------------------------------------ */
/* 站内文章卡片                                                        */
/* ------------------------------------------------------------------ */

export type CardData = {
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string | null;
  missing: boolean;
};

/**
 * 卡片采用「引用」语义：只存 slug，标题与摘要实时读取。
 * 文章被取消发布或删除时，卡片降级为一条明确的提示，而不是留空白。
 */
export async function getCardData(slug: string): Promise<CardData> {
  const post = await getPublishedPost(slug);
  if (!post) {
    return {
      slug,
      title: "",
      excerpt: "",
      coverImage: null,
      missing: true,
    };
  }
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    coverImage: post.coverImage,
    missing: false,
  };
}

/* ------------------------------------------------------------------ */
/* 后台读路径                                                          */
/* ------------------------------------------------------------------ */

export type RevisionContent = {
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

export function contentSignature(content: RevisionContent): string {
  return JSON.stringify([
    content.title,
    content.excerpt,
    content.preface,
    content.body,
    content.coverImage,
    content.tags,
    content.customCss,
    content.cssEnabled,
    content.seoTitle,
    content.seoDescription,
  ]);
}

export type AdminRevision = RevisionContent & {
  id: string;
  kind: "DRAFT" | "PUBLISHED";
  version: number;
  isLive: boolean;
  createdAt: Date;
};

export type AdminPost = {
  id: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  draft: AdminRevision;
  live: AdminRevision | null;
  revisions: AdminRevision[];
  isDirty: boolean;
};

export async function getAdminPost(id: string): Promise<AdminPost | null> {
  const post = await getDb().post.findUnique({
    where: { id },
    include: {
      revisions: { orderBy: [{ kind: "asc" }, { version: "desc" }] },
    },
  });
  if (!post) return null;

  const revisions: AdminRevision[] = post.revisions.map((revision) => ({
    id: revision.id,
    kind: revision.kind,
    version: revision.version,
    isLive: revision.isLive,
    createdAt: revision.createdAt,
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
  }));

  const draft = revisions.find((revision) => revision.kind === "DRAFT");
  if (!draft) return null;

  const live = revisions.find(
    (revision) => revision.kind === "PUBLISHED" && revision.isLive,
  ) ?? null;

  return {
    id: post.id,
    slug: post.slug,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    publishedAt: post.publishedAt,
    draft,
    live,
    revisions: revisions.filter((revision) => revision.kind === "PUBLISHED"),
    isDirty: live ? contentSignature(live) !== contentSignature(draft) : true,
  };
}

export type AdminPostRow = {
  id: string;
  slug: string;
  title: string;
  updatedAt: Date;
  publishedAt: Date | null;
  liveVersion: number | null;
  isDirty: boolean;
};

export async function listAdminPosts(): Promise<AdminPostRow[]> {
  const posts = await getDb().post.findMany({
    orderBy: { updatedAt: "desc" },
    include: { revisions: true },
  });

  const rows: AdminPostRow[] = [];

  for (const post of posts) {
    const draft = post.revisions.find((revision) => revision.kind === "DRAFT");
    if (!draft) continue;
    const live =
      post.revisions.find(
        (revision) =>
          revision.kind === "PUBLISHED" && revision.isLive,
      ) ?? null;

    rows.push({
      id: post.id,
      slug: post.slug,
      title: draft.title || "（无标题）",
      updatedAt: post.updatedAt,
      publishedAt: post.publishedAt,
      liveVersion: live?.version ?? null,
      isDirty: live ? contentSignature(draft) !== contentSignature(live) : true,
    });
  }

  return rows;
}
