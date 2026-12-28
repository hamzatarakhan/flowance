/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  cycleKey,
  dayKey,
  dayLabel,
  money,
  monthLabel,
  periodRange,
  type Period,
  type Pay,
} from "@/core/ledger";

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
        placeholder="0"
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
        {item.groupName || "بأي بند؟"}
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

const PERIODS: [Period, string][] = [
  ["day", "يوم"],
  ["week", "أسبوع"],
  ["month", "شهر"],
  ["year", "سنة"],
];
const date = (key: string) => new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8));
const sum = (list: DailyItem[]) => list.reduce((a, r) => a + (+r.amount || 0), 0);

/** What was spent, by day, week, month or year. One anchor date picks both the period and the bar. */
export function DailyView({
  items,
  limit,
  focus,
  payday = 1,
}: {
  items: DailyItem[];
  /** what the salary leaves per day this month, null with no salary */
  limit: number | null;
  /** a day to jump to, from the search */
  focus?: { date: string } | null;
  /** the salary day: a month runs from it */
  payday?: Pay;
}) {
  const today = dayKey(new Date());
  const [period, setPeriod] = useState<Period>("month");
  const [anchor, setAnchor] = useState(today);

  useEffect(() => {
    if (!focus) return;
    setPeriod("day");
    setAnchor(focus.date);
  }, [focus]);

  const first = items.reduce((a, i) => (i.date < a ? i.date : a), today);
  const [from, to] = periodRange(period, anchor, payday);
  const own = items.filter((i) => i.date >= from && i.date <= to);
  const total = sum(own);
  const inThisSalary = cycleKey(date(anchor), payday) === cycleKey(date(today), payday);
  const line = limit !== null && inThisSalary ? limit : null;

  // the step before or after, landing on its last day with spending
  const go = (dir: 1 | -1) => {
    const edge = date(dir > 0 ? to : from);
    edge.setDate(edge.getDate() + dir);
    const [a, b] = periodRange(period, dayKey(edge), payday);
    const spent = items
      .filter((i) => i.date >= a && i.date <= b && i.date <= today)
      .map((i) => i.date);
    setAnchor(spent.sort().at(-1) ?? (b > today ? today : b));
  };

  // a bar per day of the week or month, or per month of the year
  const bars =
    period === "day"
      ? []
      : period === "year"
        ? Array.from({ length: 12 }, (_, i) => {
            const key = `${anchor.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`;
            const list = own.filter((item) => item.date.startsWith(key));
            return {
              key,
              name: monthLabel(key),
              axis: String(i + 1),
              total: sum(list),
              on: anchor.startsWith(key),
              future: key > today.slice(0, 7),
              go: () =>
                setAnchor(
                  list
                    .map((r) => r.date)
                    .sort()
                    .at(-1) ?? `${key}-01`,
                ),
            };
          })
        : Array.from({ length: Math.round((+date(to) - +date(from)) / 864e5) + 1 }, (_, i) => {
            const d = date(from);
            d.setDate(d.getDate() + i);
            const key = dayKey(d);
            const axis =
              period === "week" ? WEEKDAYS[d.getDay()]! : i % 7 === 0 ? String(d.getDate()) : "";
            return {
              key,
              name: dayLabel(key),
              axis,
              total: sum(own.filter((r) => r.date === key)),
              on: key === anchor,
              future: key > today,
              go: () => setAnchor(key),
            };
          });

  const passed =
    period === "year"
      ? bars.filter((b) => !b.future && b.total > 0).length || 1
      : bars.filter((b) => !b.future).length || 1;
  const over = line === null || period === "year" ? 0 : bars.filter((b) => b.total > line).length;
  const max = Math.max(
    1,
    period !== "year" && line !== null ? line * 1.3 : 0,
    ...bars.map((b) => b.total),
  );

  // day 1 is on the right
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((box.right - e.clientX) / box.width) * bars.length);
    const hit = bars[Math.min(bars.length - 1, Math.max(0, i))]!;
    if (!hit.future && !hit.on) hit.go();
  };

  const short_ = (key: string) => dayLabel(key).replace(/^\S+ /, "");
  const title =
    period === "day"
      ? (anchor === today ? "اليوم · " : "") + dayLabel(anchor)
      : period === "week"
        ? `${short_(from)} – ${short_(to)}`
        : period === "month"
          ? Array.isArray(payday) || payday > 1
            ? `${short_(from)} – ${short_(to)}`
            : monthLabel(anchor.slice(0, 7))
          : anchor.slice(0, 4);

  const listKey = period === "year" ? anchor.slice(0, 7) : anchor;
  const list = items.filter((i) =>
    period === "year" ? i.date.startsWith(listKey) : i.date === listKey,
  );
  const groups = new Map<string, { total: number; color: string | undefined }>();
  if (period === "year")
    for (const i of list) {
      const name = i.groupName || "بدون بند";
      groups.set(name, {
        total: (groups.get(name)?.total ?? 0) + (+i.amount || 0),
        color: i.color,
      });
    }

  return (
    <>
      <div className="period-tabs" role="tablist" aria-label="عرض المصاريف">
        {PERIODS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={period === id}
            onClick={() => setPeriod(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="report-month">
        <button type="button" aria-label="اللي قبل" disabled={from <= first} onClick={() => go(-1)}>
          <ChevronRight />
        </button>
        <label className="period-name">
          <b>
            {title}
            {period === "year" ? "" : " ▾"}
          </b>
          {period !== "year" && (
            <input
              type="date"
              aria-label="اختار تاريخ"
              value={anchor}
              min={first}
              max={today}
              onClick={(e) => e.currentTarget.showPicker?.()}
              onChange={(e) => {
                const value = e.target.value;
                if (value && value <= today) setAnchor(value);
              }}
            />
          )}
        </label>
        <button type="button" aria-label="اللي بعد" disabled={to >= today} onClick={() => go(1)}>
          <ChevronLeft />
        </button>
      </div>

      <div className="chart-card">
        <span className="chart-label">مصاريفك، بدون الإيجار والفواتير</span>
        <strong className="chart-total">
          {money(total)} <small>JOD</small>
        </strong>
        <div className="chart-stats">
          {period === "day" ? (
            line === null ? (
              <span>{own.length ? operations(own.length) : "ما صرفت إشي"}</span>
            ) : (
              <span className={total > line ? "over" : ""}>
                حدّك باليوم <b>{short(line)}</b> · {total > line ? "زدت" : "باقي"}{" "}
                <b>{short(Math.abs(line - total))}</b>
              </span>
            )
          ) : (
            <>
              <span>
                {period === "year" ? "معدّل الشهر" : "معدّل اليوم"} <b>{short(total / passed)}</b>
              </span>
              {line !== null && period !== "year" && (
                <span>
                  حدّك باليوم <b>{short(line)}</b>
                </span>
              )}
            </>
          )}
        </div>

        {period === "day" ? (
          line !== null && (
            <div className={"chart-meter" + (total > line ? " over" : "")}>
              <i style={{ width: `${Math.min(100, (total / (line || 1)) * 100)}%` }} />
            </div>
          )
        ) : (
          <>
            <div
              className={"chart-plot" + (period === "month" ? "" : " wide")}
              onPointerDown={scrub}
              onPointerMove={(e) => e.buttons > 0 && scrub(e)}
            >
              {line !== null && period !== "year" && (
                <i className="chart-limit" style={{ bottom: `${(line / max) * 100}%` }} />
              )}
              {bars.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  disabled={b.future}
                  className={
                    "chart-day" +
                    (b.on ? " on" : "") +
                    (line !== null && period !== "year" && b.total > line ? " over" : "")
                  }
                  aria-label={`${b.name}: ${money(b.total)} دينار`}
                  aria-pressed={b.on}
                  onClick={b.go}
                >
                  <i
                    style={{ height: b.total ? `max(4px, ${(b.total / max) * 100}%)` : undefined }}
                  />
                </button>
              ))}
            </div>
            <div className="chart-axis" aria-hidden="true">
              {bars.map((b) => (
                <span key={b.key}>{b.axis}</span>
              ))}
            </div>
            {line !== null && period !== "year" && (
              <p className="chart-note">
                {over ? (
                  <>
                    <i />{" "}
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
          </>
        )}
      </div>

      <div className="daily-day">
        {period !== "day" && (
          <div className="day-title">
            <b>
              {period === "year"
                ? monthLabel(listKey)
                : (anchor === today ? "اليوم · " : "") + dayLabel(anchor)}
            </b>
            <span>
              {list.length ? (
                <>
                  <bdi dir="ltr">{money(sum(list))} JOD</bdi> · {operations(list.length)}
                </>
              ) : (
                "ما صرفت إشي"
              )}
            </span>
          </div>
        )}
        {period === "year" ? (
          <>
            {[...groups]
              .sort((a, b) => b[1].total - a[1].total)
              .map(([name, g]) => (
                <div className="year-group" key={name}>
                  <i style={{ background: g.color || "var(--t-low)" }} />
                  <span>{name}</span>
                  <b>{money(g.total)}</b>
                </div>
              ))}
            {list.length > 0 && (
              <button type="button" className="lv-add-due" onClick={() => setPeriod("month")}>
                شوف أيام الشهر
              </button>
            )}
          </>
        ) : (
          list.map((item) => <DailyRow key={item.id} item={item} />)
        )}
        {period === "day" && !list.length && <p className="day-empty">ما صرفت إشي بهاليوم</p>}
      </div>
    </>
  );
}
