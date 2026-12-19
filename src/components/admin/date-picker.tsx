"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toDateInputValue } from "@/lib/format";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

function parse(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const now = new Date();
  return {
    year: Number.isFinite(year) && year > 0 ? year : now.getFullYear(),
    month: Number.isFinite(month) && month >= 1 ? month : 1,
    day: Number.isFinite(day) && day >= 1 ? day : 1,
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toValue(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/**
 * 桌面端的自绘日期选择器。
 * 移动端由编辑器里的原生 <input type="date"> 负责（CSS 按断点二选一显示）。
 */
export function DatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => parse(value));
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = parse(value);
  const today = toDateInputValue(new Date());
  const currentYear = new Date().getFullYear();

  // 打开时定位到当前选中的月份
  useEffect(() => {
    if (open) {
      const next = parse(value);
      setView({ year: next.year, month: next.month, day: next.day });
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const cells = useMemo(() => {
    const firstWeekday = (new Date(view.year, view.month - 1, 1).getDay() + 6) % 7;
    const total = new Date(view.year, view.month, 0).getDate();
    const result: (number | null)[] = Array.from({ length: firstWeekday }, () => null);
    for (let day = 1; day <= total; day += 1) result.push(day);
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [view]);

  const years = useMemo(() => {
    const start = Math.min(currentYear - 12, selected.year - 2);
    const end = Math.max(currentYear + 2, selected.year + 2);
    const list: number[] = [];
    for (let year = start; year <= end; year += 1) list.push(year);
    return list;
  }, [currentYear, selected.year]);

  function shiftMonth(delta: number) {
    setView((previous) => {
      let month = previous.month + delta;
      let year = previous.year;
      if (month < 1) {
        month = 12;
        year -= 1;
      } else if (month > 12) {
        month = 1;
        year += 1;
      }
      return { ...previous, year, month };
    });
  }

  function pick(day: number) {
    onChange(toValue(view.year, view.month, day));
    setOpen(false);
  }

  return (
    <div className="date-field" ref={rootRef}>
      <button
        type="button"
        className="date-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
          <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
        </svg>
        <span>
          {selected.year}年{selected.month}月{selected.day}日
        </span>
        <svg
          className="date-caret"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div className="date-popover" role="dialog" aria-label="选择发布日期">
          <div className="date-popover-head">
            <select
              className="date-select"
              aria-label="年份"
              value={view.year}
              onChange={(event) =>
                setView((previous) => ({
                  ...previous,
                  year: Number(event.target.value),
                }))
              }
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <select
              className="date-select"
              aria-label="月份"
              value={view.month}
              onChange={(event) =>
                setView((previous) => ({
                  ...previous,
                  month: Number(event.target.value),
                }))
              }
            >
              {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                <option key={month} value={month}>
                  {month} 月
                </option>
              ))}
            </select>

            <div className="date-nav">
              <button
                type="button"
                aria-label="上个月"
                onClick={() => shiftMonth(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="下个月"
                onClick={() => shiftMonth(1)}
              >
                ›
              </button>
            </div>
          </div>

          <div className="date-weekdays" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>

          <div className="date-grid">
            {cells.map((day, index) =>
              day === null ? (
                <span key={index} className="date-cell is-empty" />
              ) : (
                <button
                  key={index}
                  type="button"
                  className="date-cell"
                  data-selected={
                    selected.year === view.year &&
                    selected.month === view.month &&
                    selected.day === day
                  }
                  data-today={today === toValue(view.year, view.month, day)}
                  onClick={() => pick(day)}
                >
                  {day}
                </button>
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
