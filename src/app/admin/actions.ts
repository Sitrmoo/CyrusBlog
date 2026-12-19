"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkThrottle,
  clearFailures,
  createSession,
  destroySession,
  isAdmin,
  recordFailure,
  verifyPassword,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  publishPost,
  restoreRevisionToDraft,
  saveDraftContent,
  undoPublish,
} from "@/lib/publishing";
import { SETTING_KEYS, setSetting } from "@/lib/settings";
import type { DraftPayload, LoginState, PublishResult, SaveResult } from "./types";

/**
 * Server Action 只做三件事：鉴权、调领域层、失效缓存。
 * 真正的发布语义在 lib/publishing.ts，那里不依赖 Next，
 * 所以能被 scripts/verify-flow.ts 直接跑集成测试。
 */

/* ------------------------------------------------------------------ */
/* 认证                                                               */
/* ------------------------------------------------------------------ */

async function assertAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error("未登录或会话已过期");
  }
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");

  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerStore.get("x-real-ip") ??
    "unknown";

  if (!checkThrottle(ip)) {
    return { error: "尝试次数过多，请十分钟后再试。" };
  }

  const ok = await verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);
  if (!ok) {
    recordFailure(ip);
    return { error: "口令不正确。" };
  }

  clearFailures(ip);
  await createSession();
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* 文章                                                               */
/* ------------------------------------------------------------------ */

export async function createPostAction(): Promise<void> {
  await assertAdmin();
  const db = getDb();

  const suffix = Math.random().toString(36).slice(2, 8);
  const post = await db.post.create({
    data: {
      slug: `untitled-${suffix}`,
      revisions: {
        create: { kind: "DRAFT", version: 0, title: "无标题" },
      },
    },
  });

  redirect(`/admin/posts/${post.id}`);
}

/** 发布/撤销后一次性失效所有受影响的页面。 */
function revalidatePost(slug: string): void {
  revalidatePath("/");
  revalidatePath("/page/[page]", "page");
  revalidatePath("/archive");
  revalidatePath("/tags");
  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/custom.css`);
  revalidatePath("/rss.xml");
  revalidatePath("/sitemap.xml");
}

function revalidateEverywhere(): void {
  // slug 可能刚被改过，简单起见整体失效；个人博客的页面数量级完全承受得起。
  revalidatePath("/", "layout");
}

export async function saveDraftAction(
  postId: string,
  input: DraftPayload,
): Promise<SaveResult> {
  await assertAdmin();
  const result = await saveDraftContent(getDb(), postId, input);
  if (result.ok && result.slug) {
    revalidateEverywhere();
  }
  return result;
}

export async function publishAction(postId: string): Promise<PublishResult> {
  await assertAdmin();
  const db = getDb();

  const result = await publishPost(db, postId);
  if (result.ok) {
    const post = await db.post.findUnique({
      where: { id: postId },
      select: { slug: true },
    });
    if (post) revalidatePost(post.slug);
  }
  return result;
}

export async function undoPublishAction(
  postId: string,
): Promise<PublishResult> {
  await assertAdmin();
  const db = getDb();

  const result = await undoPublish(db, postId);
  if (result.ok) {
    const post = await db.post.findUnique({
      where: { id: postId },
      select: { slug: true },
    });
    if (post) revalidatePost(post.slug);
  }
  return result;
}

export async function restoreRevisionAction(
  postId: string,
  revisionId: string,
): Promise<SaveResult> {
  await assertAdmin();
  return restoreRevisionToDraft(getDb(), postId, revisionId);
}

export async function deletePostAction(postId: string): Promise<void> {
  await assertAdmin();
  const db = getDb();

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { slug: true },
  });
  if (!post) redirect("/admin");

  await db.post.delete({ where: { id: postId } });
  revalidatePost(post.slug);
  redirect("/admin");
}

/* ------------------------------------------------------------------ */
/* 全局设置                                                           */
/* ------------------------------------------------------------------ */

export async function toggleCustomCssAction(formData: FormData): Promise<void> {
  await assertAdmin();
  const next = formData.get("enabled") === "true";
  await setSetting(SETTING_KEYS.customCssEnabled, String(next));
  revalidatePath("/", "layout");
}
