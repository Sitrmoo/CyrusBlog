import postcss from "postcss";

/**
 * 每篇文章的自定义 CSS。
 *
 * 线上文章页有意允许它作用于整页：正文、标题、文前提示、站内卡片、
 * 导航、页脚和页面背景都可以改，这样一篇文章能有完整的氛围，
 * 而不是只有正文换了颜色。样式表只在该文章页加载，不进入首页、
 * 归档、标签、关于页或后台。
 *
 * 仍然保留的结构性限制：
 *   1. 解析后做黑名单校验：禁 @import / @font-face 等外部资源入口，
 *      禁一切外部 url()，禁脚本型表达式；
 *   2. 服务端以独立 text/css 资源下发，CSP 可以保持 style-src 'self'；
 *   3. 后台预览不直接注入全局 CSS，而是把同一份样式收进
 *      .preview-article，避免草稿样式污染编辑器本身。预览里针对
 *      导航、页脚等文章外元素的选择器不会命中，这是预期行为。
 */

export const CUSTOM_CSS_LIMIT = 20_000;

const BLOCKED_AT_RULES = new Set([
  "import",
  "font-face",
  "charset",
  "namespace",
  "page",
]);

/** 这些 @ 规则不能嵌在后台预览的 @scope 里，需要提到顶层。 */
const HOISTED_AT_RULES = new Set([
  "keyframes",
  "-webkit-keyframes",
  "property",
  "counter-style",
]);

const BLOCKED_PROPERTIES = new Set(["behavior", "-moz-binding"]);

export type CustomCssResult = {
  ok: boolean;
  /** 文章页下发的全局 CSS。 */
  css: string;
  /** 后台预览用的收束版 CSS，只作用于预览区。 */
  previewCss: string;
  problems: string[];
};

function findExternalUrl(value: string): string | null {
  const pattern = /url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(value)) !== null) {
    const target = (match[2] ?? "").trim();
    if (!target) continue;
    if (target.startsWith("data:") || target.startsWith("#")) continue;
    return target;
  }
  return null;
}

/**
 * 把全局 CSS 改写成后台预览版：
 * - 整段收进 @scope (.preview-article)，不碰编辑器界面；
 * - :root / html / body 开头的选择器改指预览根节点，
 *   这样变量和页面底色类规则在预览里也能看出效果；
 * - position: fixed / sticky 降级，避免预览元素盖住整个后台。
 */
function toPreviewCss(root: postcss.Root): string {
  const preview = root.clone();

  preview.walkRules((rule) => {
    rule.selectors = rule.selectors.map((selector) =>
      selector.replace(
        /^(\s*)(?::root|html|body)(?=$|[\s>+~:.#[])/i,
        "$1:scope",
      ),
    );
  });

  preview.walkDecls((decl) => {
    if (decl.prop.toLowerCase() !== "position") return;
    const value = decl.value.trim().toLowerCase();
    if (value === "fixed") decl.value = "absolute";
    if (value === "sticky") decl.value = "relative";
  });

  const hoisted: string[] = [];
  preview.walkAtRules((atRule) => {
    if (HOISTED_AT_RULES.has(atRule.name.toLowerCase())) {
      hoisted.push(atRule.toString());
      atRule.remove();
    }
  });

  const body = preview.toString().trim();
  const scoped = body ? `@scope (.preview-article) {\n${body}\n}` : "";
  return [...hoisted, scoped].filter(Boolean).join("\n\n");
}

export function validateCustomCss(raw: string): CustomCssResult {
  const problems = new Set<string>();
  const source = raw.trim();

  if (!source) return { ok: true, css: "", previewCss: "", problems: [] };

  if (source.length > CUSTOM_CSS_LIMIT) {
    problems.add(`自定义 CSS 不能超过 ${CUSTOM_CSS_LIMIT} 个字符`);
  }

  let root;
  try {
    root = postcss.parse(source);
  } catch (error) {
    return {
      ok: false,
      css: "",
      previewCss: "",
      problems: [
        `CSS 语法错误：${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }

  root.walkAtRules((atRule) => {
    const name = atRule.name.toLowerCase();
    if (BLOCKED_AT_RULES.has(name)) {
      problems.add(`不允许使用 @${name}`);
    }
  });

  root.walkDecls((decl) => {
    const prop = decl.prop.toLowerCase();
    const value = decl.value;

    if (BLOCKED_PROPERTIES.has(prop)) {
      problems.add(`不允许使用 ${prop} 属性`);
    }

    const external = findExternalUrl(value);
    if (external) {
      problems.add(`不允许加载外部资源：url(${external})`);
    }

    if (/expression\s*\(/i.test(value) || /javascript:/i.test(value)) {
      problems.add("不允许使用脚本型表达式");
    }
  });

  if (problems.size > 0) {
    return { ok: false, css: "", previewCss: "", problems: [...problems] };
  }

  return {
    ok: true,
    css: source,
    previewCss: toPreviewCss(root),
    problems: [],
  };
}
