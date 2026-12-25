/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { dayKey, dayLabel, money, monthLabel } from "@/core/ledger";

const g = (): any => window as any;

export interface DailyItem {
  id: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  groupName?: string;
  color?: string;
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

const operations = (n: number) =>
  n === 1 ? "عملية وحدة" : n === 2 ? "عمليتين" : `${n} ${n <= 10 ? "عمليات" : "عملية"}`;
const WEEKDAYS = ["أحد", "إثنين", "ثلاثا", "أربعا", "خميس", "جمعة", "سبت"];
const short = (n: number) => money(n, Number.isInteger(n) ? 0 : 1);

/** The month at a glance: a bar for every day. Tap or drag along the bars to open a day. */
export function DailyView({
  items,
  limit,
  focus,
}: {
  items: DailyItem[];
  /** what the salary leaves per day this month, null with no salary */
  limit: number | null;
  /** a day to jump to, from the search */
  focus?: { date: string } | null;
}) {
  const today = dayKey(new Date());
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [picked, setPicked] = useState("");

  useEffect(() => {
    if (!focus) return;
    setMonth(focus.date.slice(0, 7));
    setPicked(focus.date);
  }, [focus]);

  // every month from the first expense to now, so the calendar can never land outside the list
  const first = items.reduce((a, i) => (i.date < a ? i.date : a), today).slice(0, 7);
  const months: string[] = [];
  for (
    let d = new Date(+first.slice(0, 4), +first.slice(5) - 1, 1);
    ;
    d.setMonth(d.getMonth() + 1)
  ) {
    const key = dayKey(d).slice(0, 7);
    if (key > thisMonth) break;
    months.push(key);
  }
  const at = months.indexOf(month);
  const current = month === thisMonth;
  const year = +month.slice(0, 4);
  const m = +month.slice(5);
  const line = current && limit !== null ? limit : null;

  const days = Array.from({ length: new Date(year, m, 0).getDate() }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`;
    const own = items.filter((item) => item.date === date);
    return { date, items: own, total: own.reduce((a, r) => a + (+r.amount || 0), 0) };
  });
  const total = days.reduce((a, d) => a + d.total, 0);
  const passed = current ? +today.slice(8) : days.length;
  const over = line === null ? 0 : days.filter((d) => d.total > line).length;
  const max = Math.max(1, (line ?? 0) * 1.3, ...days.map((d) => d.total));

  const lastSpent = [...days].reverse().find((d) => d.total > 0)?.date;
  const fallback = current ? (days[passed - 1]!.total ? today : (lastSpent ?? today)) : lastSpent;
  const day =
    days.find((d) => d.date === picked) ?? days.find((d) => d.date === fallback) ?? days[0]!;
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = strip.current;
    const on = box?.querySelector('[aria-pressed="true"]');
    if (!box || !on) return;
    const a = box.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    box.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  }, [day.date]);

  // day 1 is on the right
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((box.right - e.clientX) / box.width) * days.length);
    const hit = days[Math.min(days.length - 1, Math.max(0, i))]!;
    if (hit.date <= today) setPicked(hit.date);
  };

  return (
    <>
      <div className="report-month">
        <button
          type="button"
          aria-label="الشهر اللي قبل"
          disabled={at <= 0}
          onClick={() => setMonth(months[at - 1]!)}
        >
          <ChevronRight />
        </button>
        <select aria-label="اختار الشهر" value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((key) => (
            <option key={key} value={key}>
              {monthLabel(key)}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="الشهر اللي بعد"
          disabled={at >= months.length - 1}
          onClick={() => setMonth(months[at + 1]!)}
        >
          <ChevronLeft />
        </button>
      </div>

      <div className="chart-card">
        <span className="chart-label">مصاريفك اليومية، بدون الإيجار والفواتير</span>
        <strong className="chart-total">
          {money(total)} <small>JOD</small>
        </strong>
        <div className="chart-stats">
          <span>
            معدّل اليوم <b>{short(total / passed)}</b>
          </span>
          {line !== null && (
            <span>
              حدّك باليوم <b>{short(line)}</b>
            </span>
          )}
        </div>

        <div
          className="chart-plot"
          onPointerDown={scrub}
          onPointerMove={(e) => e.buttons > 0 && scrub(e)}
        >
          {line !== null && (
            <i className="chart-limit" style={{ bottom: `${(line / max) * 100}%` }} />
          )}
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              disabled={d.date > today}
              className={
                "chart-day" +
                (d.date === day.date ? " on" : "") +
                (line !== null && d.total > line ? " over" : "")
              }
              aria-label={`${dayLabel(d.date)}: ${money(d.total)} دينار`}
              aria-pressed={d.date === day.date}
              onClick={() => setPicked(d.date)}
            >
              <i style={{ height: d.total ? `max(4px, ${(d.total / max) * 100}%)` : undefined }} />
            </button>
          ))}
        </div>
        <div className="chart-axis" aria-hidden="true">
          {days.map((d, i) => (
            <span key={d.date}>{i % 7 === 0 ? i + 1 : ""}</span>
          ))}
        </div>

        {line !== null && (
          <p className="chart-note">
            {over ? (
              <>
                <i className="over" />{" "}
                {over === 1
                  ? "يوم واحد"
                  : over === 2
                    ? "يومين"
                    : `${over} ${over <= 10 ? "أيام" : "يوم"}`}{" "}
                فوق حدّك
              </>
            ) : (
              "ولا يوم فوق حدّك"
            )}
            <span className="chart-key">الخط = حدّك</span>
          </p>
        )}
      </div>

      <div className="day-strip" ref={strip}>
        {days
          .filter((d) => d.date <= today)
          .map((d) => (
            <button
              key={d.date}
              type="button"
              aria-pressed={d.date === day.date}
              aria-label={dayLabel(d.date)}
              onClick={() => setPicked(d.date)}
            >
              <small>{WEEKDAYS[new Date(year, m - 1, +d.date.slice(8)).getDay()]}</small>
              <b>{+d.date.slice(8)}</b>
              <i className={!d.total ? "" : line !== null && d.total > line ? "over" : "has"} />
            </button>
          ))}
      </div>

      <div className="daily-day">
        <label className="day-title">
          <b>
            {day.date === today ? "اليوم · " : ""}
            {dayLabel(day.date)} ▾
          </b>
          <span>
            {day.total ? (
              <>
                <bdi dir="ltr">{money(day.total)} JOD</bdi> · {operations(day.items.length)}
              </>
            ) : (
              "ما صرفت إشي"
            )}
          </span>
          <input
            type="date"
            aria-label="اختار تاريخ"
            value={day.date}
            min={`${first}-01`}
            max={today}
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => {
              const date = e.target.value;
              if (!date || date > today) return;
              setMonth(date.slice(0, 7));
              setPicked(date);
            }}
          />
        </label>
        {day.items.map((item) => (
          <DailyRow key={item.id} item={item} />
        ))}
      </div>
    </>
  );
}
