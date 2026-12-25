/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";

const g = (): any => window as any;

export interface DailyItem {
  id: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  groupName?: string;
  color?: string;
}

export interface DailyDay {
  date: string;
  label: string;
  isToday: boolean;
  items: DailyItem[];
  total: number;
}

function DailyRow({ item }: { item: DailyItem }) {
  const w = g();
  const [openDate, setOpenDate] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <div className={"daily-item" + (open ? " open" : "")} data-id={item.id}>
      <span className="daily-item-tile" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
          <path d="M9 8h6M9 12h6" />
        </svg>
      </span>
      <div className="daily-item-main">
        <input
          className="daily-item-name"
          defaultValue={item.name}
          placeholder="اسم المصروف"
          onBlur={(e) => w.dailyUpdate(item.id, "name", e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <input
          className="daily-item-amt"
          type="number"
          inputMode="decimal"
          step="0.001"
          defaultValue={(+item.amount || 0).toFixed(3)}
          onBlur={(e) => w.dailyUpdate(item.id, "amount", e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span className="daily-item-cur">JOD</span>
      </div>

      <button
        type="button"
        className={"daily-group" + (item.groupName ? "" : " empty")}
        onClick={() => w.pickDailyGroup(item.id)}
      >
        {item.groupName && <i style={{ background: item.color }} />}
        {item.groupName || "بأي مجموعة؟"}
      </button>

      <button
        className="lv-more"
        aria-label="خيارات المصروف"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.9" />
          <circle cx="12" cy="12" r="1.9" />
          <circle cx="19" cy="12" r="1.9" />
        </svg>
      </button>

      <div className="daily-item-actions">
        <button
          className={"daily-icon-btn" + (openDate ? " on" : "")}
          title="تغيير التاريخ"
          onClick={() => setOpenDate((v) => !v)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M8 3v4M16 3v4M3 10h18" />
          </svg>
          التاريخ
        </button>
        <button className="daily-icon-btn del" title="حذف" onClick={() => w.dailyDelete(item.id)}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <polyline points="2 4 14 4" />
            <path d="M12 4l-.8 9H4.8L4 4" />
          </svg>
          حذف
        </button>
      </div>

      {openDate && (
        <input
          className="daily-item-date"
          type="date"
          defaultValue={item.date}
          onChange={(e) => {
            w.dailyUpdate(item.id, "date", e.currentTarget.value);
            setOpenDate(false);
          }}
        />
      )}
    </div>
  );
}

const RANGES: { k: string; label: string }[] = [
  { k: "today", label: "اليوم" },
  { k: "week", label: "الأسبوع" },
  { k: "month", label: "الشهر" },
  { k: "all", label: "الكل" },
];

export function DailyView({
  days,
  total,
  count,
  range = "month",
  rangeLabel = "هذا الشهر",
}: {
  days: DailyDay[];
  total: number;
  count: number;
  range?: string;
  rangeLabel?: string;
}) {
  const w = g();
  const fmt = (n: number) => (w.f ? w.f(n, 3) : n);

  return (
    <>
      <div className="daily-ranges">
        {RANGES.map((r) => (
          <button
            key={r.k}
            className={"daily-range" + (r.k === range ? " on" : "")}
            onClick={() => w.setDailyRange(r.k)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="daily-top">
        <div className="daily-top-info">
          <span className="daily-top-label">مصاريف {rangeLabel}</span>
          <span className="daily-top-amt">{fmt(total)} JOD</span>
        </div>
        <span className="daily-top-count">{count} {count >= 3 && count <= 10 ? "عمليات" : "عملية"}</span>
      </div>

      {days.length === 0 && <div className="daily-empty">اضغط ＋ تحت وسجّل أول مصروف</div>}

      {days.map((day, i) => (
        <DayGroup key={day.date} day={day} fmt={fmt} defaultOpen={days.length <= 3 || i === 0} />
      ))}
    </>
  );
}

function DayGroup({
  day,
  fmt,
  defaultOpen,
}: {
  day: DailyDay;
  fmt: (n: number) => any;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={"daily-day" + (open ? "" : " collapsed")}>
      <div className="daily-day-head" onClick={() => setOpen((v) => !v)}>
        <span className={"daily-day-label" + (day.isToday ? " today" : "")}>
          <svg
            className="daily-day-chev"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="4 6 8 10 12 6" />
          </svg>
          {day.isToday ? "اليوم · " : ""}
          {day.label}
          <span className="daily-day-count">{day.items.length}</span>
        </span>
        <span className="daily-day-total">{fmt(day.total)} JOD</span>
      </div>

      {open && day.items.map((item) => <DailyRow key={item.id} item={item} />)}
    </div>
  );
}
