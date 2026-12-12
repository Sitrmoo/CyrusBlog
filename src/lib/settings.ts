import { getDb, isDatabaseConfigured } from "@/lib/db";

/**
 * 键值配置。目前只用于两件事：
 *   1. 全站自定义 CSS 的总开关（出事时一键关掉，不必改数据）
 *   2. 站点副标题等可以后台改的小文案
 *
 * 带 30 秒进程内缓存：设置读得非常频繁，但改动极少。
 */
const TTL_MS = 30_000;

type Cache = { at: number; values: Record<string, string> };
const globalForSettings = globalThis as unknown as {
  __devblogSettings?: Cache;
};

export const SETTING_KEYS = {
  customCssEnabled: "custom_css_enabled",
  siteDescription: "site_description",
} as const;

async function loadAll(): Promise<Record<string, string>> {
  const cached = globalForSettings.__devblogSettings;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.values;

  if (!isDatabaseConfigured()) return {};

  try {
    const rows = await getDb().setting.findMany();
    const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    globalForSettings.__devblogSettings = { at: Date.now(), values };
    return values;
  } catch {
    return cached?.values ?? {};
  }
}

export async function getSetting(
  key: string,
  fallback: string,
): Promise<string> {
  const all = await loadAll();
  return all[key] ?? fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await getDb().setting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  globalForSettings.__devblogSettings = undefined;
}

export async function isCustomCssGloballyEnabled(): Promise<boolean> {
  const raw = await getSetting(SETTING_KEYS.customCssEnabled, "true");
  return raw !== "false";
}
