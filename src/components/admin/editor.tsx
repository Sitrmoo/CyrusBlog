"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { PostCard } from "@/components/post-card";
import { DatePicker } from "@/components/admin/date-picker";
import { dateInputToIso, toDateInputValue } from "@/lib/format";
import type { AdminPost } from "@/lib/posts";
import {
  deletePostAction,
  publishAction,
  restoreRevisionAction,
  saveDraftAction,
  undoPublishAction,
} from "@/app/admin/actions";
import type { PreviewResponse } from "@/app/admin/types";

type FormState = {
  title: string;
  slug: string;
  publishedAt: string;
  excerpt: string;
  preface: string;
  body: string;
  coverImage: string;
  tags: string;
  customCss: string;
  cssEnabled: boolean;
  seoTitle: string;
  seoDescription: string;
};

type Status = "clean" | "dirty" | "saving" | "saved" | "error";

const EMPTY_PREVIEW: PreviewResponse = {
  blocks: [],
  prefaceHtml: "",
  scopedCss: "",
  cssProblems: [],
};

function initialForm(post: AdminPost): FormState {
  return {
    title: post.draft.title,
    slug: post.slug,
    publishedAt: toDateInputValue(post.publishedAt),
    excerpt: post.draft.excerpt,
    preface: post.draft.preface,
    body: post.draft.body,
    coverImage: post.draft.coverImage ?? "",
    tags: post.draft.tags.join(", "),
    customCss: post.draft.customCss,
    cssEnabled: post.draft.cssEnabled,
    seoTitle: post.draft.seoTitle ?? "",
    seoDescription: post.draft.seoDescription ?? "",
  };
}

function parseTags(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export function Editor({ post }: { post: AdminPost }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => initialForm(post));
  const [status, setStatus] = useState<Status>("clean");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [liveVersion, setLiveVersion] = useState<number | null>(
    post.live?.version ?? null,
  );
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ version: number | null } | null>(null);
  const [preview, setPreview] = useState<PreviewResponse>(EMPTY_PREVIEW);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [showHistory, setShowHistory] = useState(false);

  const mounted = useRef(false);

  /* --- 变更即标脏 ------------------------------------------------- */

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    setStatus("dirty");
  }, [form]);

  /* --- 自动保存 ---------------------------------------------------- */

  const save = useCallback(async (): Promise<boolean> => {
    setStatus("saving");
    setSaveError(null);

    const result = await saveDraftAction(post.id, {
      title: form.title,
      slug: form.slug,
      excerpt: form.excerpt,
      preface: form.preface,
      body: form.body,
      coverImage: form.coverImage,
      tags: parseTags(form.tags),
      customCss: form.customCss,
      cssEnabled: form.cssEnabled,
      seoTitle: form.seoTitle,
      seoDescription: form.seoDescription,
      publishedAt: dateInputToIso(form.publishedAt),
    });

    if (!result.ok) {
      setStatus("error");
      setSaveError(result.error ?? "保存失败");
      return false;
    }

    setStatus("saved");
    setSavedAt(result.savedAt ?? new Date().toISOString());
    return true;
  }, [form, post.id]);

  useEffect(() => {
    if (status !== "dirty") return;
    const timer = window.setTimeout(() => {
      void save();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [status, save]);

  /* --- 预览（与前台同一条渲染管线）--------------------------------- */

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const response = await fetch("/admin/api/preview", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            body: form.body,
            preface: form.preface,
            customCss: form.customCss,
            cssEnabled: form.cssEnabled,
          }),
          signal: controller.signal,
        });
        if (!response.ok) return;
        setPreview((await response.json()) as PreviewResponse);
      } catch {
        // 被下一次输入取消，属于正常路径
      } finally {
        setPreviewLoading(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [form.body, form.customCss, form.cssEnabled]);

  /* --- 发布 / 撤销 -------------------------------------------------- */

  const handlePublish = useCallback(async () => {
    setPublishing(true);
    const saved = await save();
    if (!saved) {
      setPublishing(false);
      return;
    }

    const result = await publishAction(post.id);
    if (result.ok) {
      setLiveVersion(result.version ?? null);
      setToast({ version: result.version ?? null });
      router.refresh();
      window.setTimeout(() => setToast(null), 12_000);
    } else {
      setStatus("error");
      setSaveError(result.error ?? "发布失败");
    }
    setPublishing(false);
  }, [post.id, router, save]);

  const handleUndo = useCallback(async () => {
    const result = await undoPublishAction(post.id);
    if (result.ok) {
      setLiveVersion(result.version ?? null);
      setToast(null);
      router.refresh();
    }
  }, [post.id, router]);

  const handleDelete = useCallback(async () => {
    const ok = window.confirm(
      "删除后无法恢复，历史版本也会一起消失。确定删除？",
    );
    if (!ok) return;
    await deletePostAction(post.id);
  }, [post.id]);

  const handleRestore = useCallback(
    async (revisionId: string) => {
      const ok = window.confirm("把这个版本复制回草稿？线上不受影响，需再次发布。");
      if (!ok) return;
      const result = await restoreRevisionAction(post.id, revisionId);
      if (result.ok) {
        window.location.reload();
      } else {
        setSaveError(result.error ?? "恢复失败");
      }
    },
    [post.id],
  );

  /* --- 快捷键 ------------------------------------------------------ */

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === "s") {
        event.preventDefault();
        void save();
      }
      if (event.key === "Enter") {
        event.preventDefault();
        void handlePublish();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [save, handlePublish]);

  /* --- 展示 -------------------------------------------------------- */

  const statusLabel =
    status === "saving"
      ? "保存中…"
      : status === "dirty"
        ? "有未保存的修改"
        : status === "error"
          ? "保存失败"
          : savedAt
            ? `已保存 ${new Date(savedAt).toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : "已保存";

  const statusClass =
    status === "error"
      ? "status-pill is-error"
      : status === "dirty"
        ? "status-pill is-dirty"
        : "status-pill";

  return (
    <div>
      <div className="editor-head">
        <div className="editor-head-left">
          <Link href="/admin" className="admin-ghost">
            ← 返回
          </Link>
          <span className={statusClass}>{statusLabel}</span>
          {liveVersion === null ? (
            <span className="status-pill">未发布</span>
          ) : (
            <span className="status-pill is-live">线上 v{liveVersion}</span>
          )}
        </div>

        <div className="editor-head-actions">
          <button type="button" className="btn btn-sm" onClick={() => void save()}>
            保存
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => void handlePublish()}
            disabled={publishing}
          >
            {publishing ? "发布中…" : "发布"}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => void handleDelete()}
          >
            删除
          </button>
        </div>
      </div>

      {saveError ? (
        <p className="notice notice-error" style={{ marginBottom: "1rem" }}>
          {saveError}
        </p>
      ) : null}

      <div className="editor-grid">
        {/* 左：字段 */}
        <div>
          <label className="field">
            <span className="field-label">标题</span>
            <input
              className="input input-title"
              value={form.title}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, title: event.target.value }))
              }
              placeholder="写点什么"
            />
          </label>

          <div className="field">
            <span className="field-label">发布日期</span>
            <div className="date-control">
              <input
                type="date"
                className="input date-native"
                value={form.publishedAt}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    publishedAt: event.target.value,
                  }))
                }
              />
              <DatePicker
                value={form.publishedAt}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, publishedAt: value }))
                }
              />
            </div>
            <p className="hint">显示在文章与列表里，也决定归档中的位置。</p>
          </div>

          <div className="field-row">
            <label className="field">
              <span className="field-label">路径 slug</span>
              <input
                className="input"
                value={form.slug}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, slug: event.target.value }))
                }
              />
            </label>
            <label className="field">
              <span className="field-label">标签（逗号分隔）</span>
              <input
                className="input"
                value={form.tags}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, tags: event.target.value }))
                }
                placeholder="随笔, 代码"
              />
            </label>
          </div>

          <label className="field">
            <span className="field-label">摘要（列表与卡片用）</span>
            <textarea
              className="textarea"
              rows={2}
              value={form.excerpt}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, excerpt: event.target.value }))
              }
            />
          </label>

          <label className="field">
            <span className="field-label">
              文前提示（可选）
              <span className="mono" style={{ textTransform: "none" }}>
                显示在正文之前
              </span>
            </span>
            <textarea
              className="textarea"
              rows={3}
              value={form.preface}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, preface: event.target.value }))
              }
              placeholder="写点在正文之前想说的话，支持 Markdown。留空则不显示。"
            />
            <p className="hint">
              不受文章自定义 CSS 影响，始终清晰可读。
            </p>
          </label>

          <label className="field">
            <span className="field-label">
              正文 · Markdown
              <span className="mono" style={{ textTransform: "none" }}>
                插入卡片：<code>:::post slug</code>
              </span>
            </span>
            <textarea
              className="textarea textarea-body"
              value={form.body}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, body: event.target.value }))
              }
              spellCheck={false}
              placeholder={"# 开头写标题之外的正文\n\n:::post some-post-slug"}
            />
            <p className="hint">
              <kbd>⌘S</kbd> 保存 · <kbd>⌘↵</kbd> 发布。停下 1.2 秒会自动保存。
            </p>
          </label>

          <label className="field">
            <span className="field-label">封面图地址（可选）</span>
            <input
              className="input"
              value={form.coverImage}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, coverImage: event.target.value }))
              }
              placeholder="https://…"
            />
          </label>

          <details className="field" open={false}>
            <summary
              className="field-label"
              style={{ cursor: "pointer", textTransform: "none" }}
            >
              SEO 标题与描述（可选）
            </summary>
            <input
              className="input"
              style={{ marginTop: "0.5rem" }}
              value={form.seoTitle}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, seoTitle: event.target.value }))
              }
              placeholder="留空则用文章标题"
            />
            <textarea
              className="textarea"
              style={{ marginTop: "0.5rem" }}
              rows={2}
              value={form.seoDescription}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  seoDescription: event.target.value,
                }))
              }
              placeholder="留空则用摘要"
            />
          </details>

          <div className="field">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.cssEnabled}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    cssEnabled: event.target.checked,
                  }))
                }
              />
              这篇文章启用自定义 CSS
            </label>

            <textarea
              className="textarea textarea-css"
              style={{ marginTop: "0.6rem" }}
              value={form.customCss}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, customCss: event.target.value }))
              }
              spellCheck={false}
              placeholder={".post-content h2 {\n  color: #c2410c;\n}"}
            />
            <p className="hint">
              作用域固定在正文容器内，且到卡片处截止。禁止外部
              <code>url()</code>、<code>@import</code>、
              <code>position: fixed</code>。
            </p>

            {preview.cssProblems.length > 0 ? (
              <div className="notice notice-warn" style={{ marginTop: "0.6rem" }}>
                自定义 CSS 未通过校验，线上不会生效：
                <ul>
                  {preview.cssProblems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="field">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowHistory((value) => !value)}
            >
              {showHistory ? "收起历史版本" : `历史版本（${post.revisions.length}）`}
            </button>

            {showHistory ? (
              <div style={{ marginTop: "0.75rem" }}>
                {post.revisions.length === 0 ? (
                  <p className="hint">还没有发布过任何版本。</p>
                ) : (
                  post.revisions.map((revision) => (
                    <div key={revision.id} className="revision-row">
                      <div className="revision-row-main">
                        <span className="mono">v{revision.version}</span>
                        <span className="revision-row-title">
                          {revision.title}
                        </span>
                        <span className="mono">
                          {new Date(revision.createdAt).toLocaleString("zh-CN")}
                        </span>
                        {revision.isLive ? (
                          <span className="status-pill is-live">线上</span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => void handleRestore(revision.id)}
                      >
                        恢复到草稿
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* 右：预览 */}
        <div className="preview-pane">
          <div className="preview-toolbar">
            <span className="preview-toolbar-label">
              预览{previewLoading ? " · 渲染中" : ""}
            </span>
            <div className="width-toggle">
              <button
                type="button"
                aria-pressed={width === "desktop"}
                onClick={() => setWidth("desktop")}
              >
                桌面
              </button>
              <button
                type="button"
                aria-pressed={width === "mobile"}
                onClick={() => setWidth("mobile")}
              >
                手机
              </button>
            </div>
          </div>

          <div className="preview-scroll">
            <div className="preview-article" data-width={width}>
              <h1 className="preview-title">{form.title || "无标题"}</h1>
              <div className="preview-meta">
                {form.tags || "无标签"} · 预览 · 与线上同一套渲染
              </div>

              {preview.scopedCss ? (
                <style dangerouslySetInnerHTML={{ __html: preview.scopedCss }} />
              ) : null}

              {preview.prefaceHtml ? (
                <aside className="post-preface" aria-label="文前提示">
                  <p className="post-preface-label">写在前面</p>
                  <div
                    className="post-preface-body"
                    dangerouslySetInnerHTML={{ __html: preview.prefaceHtml }}
                  />
                </aside>
              ) : null}

              <div className="post-content">
                {preview.blocks.length === 0 ? (
                  <p className="preview-empty">正文还是空的。</p>
                ) : (
                  preview.blocks.map((block, index) =>
                    block.kind === "html" ? (
                      <div
                        key={index}
                        dangerouslySetInnerHTML={{ __html: block.html }}
                      />
                    ) : (
                      <PostCard key={index} data={block.data} />
                    ),
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast ? (
        <div className="toast" role="status">
          <span>
            已发布{toast.version !== null ? ` v${toast.version}` : ""}
            {toast.version !== null && liveVersion !== null
              ? " · 线上已更新"
              : ""}
          </span>
          <button type="button" onClick={() => void handleUndo()}>
            撤销
          </button>
        </div>
      ) : null}
    </div>
  );
}
