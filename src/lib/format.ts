const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "Asia/Shanghai",
});

const compactFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Shanghai",
});

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return dateFormatter.format(date);
}

export function formatCompactDate(
  value: Date | string | null | undefined,
): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return compactFormatter.format(date);
}

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 按北京时间拆分日期，避免服务端（UTC）和读者看到不同的「年/日」。 */
export function shanghaiDateParts(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = partsFormatter.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  return {
    year,
    month,
    day,
    key: `${year}-${month}-${day}`,
    monthDay: `${month}-${day}`,
  };
}

/** 给 <input type="date"> 用的 YYYY-MM-DD（北京时间） */
export function toDateInputValue(value: Date | string | null | undefined): string {
  if (!value) return todayInputValue();
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return todayInputValue();
  return shanghaiDateParts(date).key;
}

export function todayInputValue(): string {
  return shanghaiDateParts(new Date()).key;
}

/** 日期选择器只提供日期；存成北京时间中午，避免时区把日期挪到前后一天。 */
export function dateInputToIso(value: string): string {
  return new Date(`${value}T12:00:00+08:00`).toISOString();
}

export function readingTime(source: string): number {
  const chinese = (source.match(/[\u4e00-\u9fa5]/g) ?? []).length;
  const words = source
    .replace(/[\u4e00-\u9fa5]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  // 中文按 400 字/分钟，英文按 220 词/分钟
  const minutes = chinese / 400 + words / 220;
  return Math.max(1, Math.round(minutes));
}
