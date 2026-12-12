import postcss from "postcss";

/**
 * 每篇文章的自定义 CSS。
 *
 * 安全模型不依赖「相信作者」，而是三道结构性限制：
 *   1. 解析后做黑名单校验：禁 @import / @font-face，禁一切外部 url()，
 *      禁 position:fixed|sticky（覆盖层钓鱼），禁脚本型表达式；
 *   2. 用原生 @scope 把整段 CSS 关进 .post-content，并在 .embed-card 处截断，
 *      于是文章 CSS 无法影响站内卡片、导航和后台；
 *   3. 服务端以独立 text/css 资源下发，CSP 可以保持 style-src 'self'。
 *
 * 不支持 @scope 的老浏览器会直接忽略整段样式，也就是「装饰失效」而
 * 不是「版式崩坏」——这是有意的降级方向。
 */

export const CUSTOM_CSS_LIMIT = 20_000;

const BLOCKED_AT_RULES = new Set([
  "import",
  "font-face",
  "charset",
  "namespace",
  "page",
]);

/** 这些 @ 规则是全局的，不能嵌在 @scope 里，需要提到顶层。 */
const HOISTED_AT_RULES = new Set([
  "keyframes",
  "-webkit-keyframes",
  "property",
  "counter-style",
]);

const BLOCKED_PROPERTIES = new Set(["behavior", "-moz-binding"]);

export type CustomCssResult = {
  ok: boolean;
  scoped: string;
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

export function validateCustomCss(raw: string): CustomCssResult {
  const problems = new Set<string>();
  const source = raw.trim();

  if (!source) return { ok: true, scoped: "", problems: [] };

  if (source.length > CUSTOM_CSS_LIMIT) {
    problems.add(`自定义 CSS 不能超过 ${CUSTOM_CSS_LIMIT} 个字符`);
  }

  let root;
  try {
    root = postcss.parse(source);
  } catch (error) {
    return {
      ok: false,
      scoped: "",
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

    if (prop === "position" && /^(fixed|sticky)$/i.test(value.trim())) {
      problems.add(
        `不允许 position: ${value.trim()}（会盖住页面或拦截点击）`,
      );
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
    return { ok: false, scoped: "", problems: [...problems] };
  }

  const hoisted: string[] = [];
  root.walkAtRules((atRule) => {
    if (HOISTED_AT_RULES.has(atRule.name.toLowerCase())) {
      hoisted.push(atRule.toString());
      atRule.remove();
    }
  });

  const body = root.toString().trim();
  const scoped = body
    ? `@scope (.post-content) to (.embed-card) {\n${body}\n}`
    : "";

  return {
    ok: true,
    scoped: [...hoisted, scoped].filter(Boolean).join("\n\n"),
    problems: [],
  };
}
