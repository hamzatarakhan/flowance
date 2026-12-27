import { PageHeader } from "@/components/flowance/PageHeader";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, Fragment, type ReactNode } from "react";

import { monthLabel, payDay, reportLeft, salaryLabel } from "@/core/ledger";
import { useLayout } from "@/lib/layout";
import { useMonth } from "@/lib/month-store";
import { useTween } from "@/lib/use-tween";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Item = { id: string; name: string; amount: number; bill: boolean; date: string };
type Group = { id: string; name: string; color: string; total: number; items: Item[] };
type Month = {
  key: string;
  current: boolean;
  label: string;
  budget: number;
  bills: number;
  daily: number;
  due: number;
  keep: number;
  total: number;
  groups: Group[];
};

const money = (n: number) => n.toFixed(3);
const w = () => window as any;
const markTab = (open: boolean) => {
  document.getElementById("modeTabReport")?.classList.toggle("on", open);
  if (open)
    document
      .querySelectorAll("#modeTabMonthly, #modeTabDaily, #modeTabSettings")
      .forEach((t) => t.classList.remove("on"));
};

// the engine's group colours; a chart must not give two slices the same one
const PALETTE = ["#4F8EF7", "#2DC9A2", "#A97CF8", "#F2B040", "#FF7A9A", "#38BDF8"];
const OTHER = "#8a93a6";
const RING = 2 * Math.PI * 62;

/** The five biggest groups, the rest folded into one slice. */
function slicesOf(groups: Group[]) {
  const sorted = [...groups].sort((a, b) => b.total - a.total);
  const head = sorted.slice(0, sorted.length > 6 ? 5 : 6);
  const used = new Set<string>();
  const slices = head.map((g) => {
    const color =
      g.color === OTHER || !used.has(g.color) ? g.color : PALETTE.find((c) => !used.has(c))!;
    used.add(color);
    return { id: g.id, name: g.name, total: g.total, color };
  });
  const rest = sorted.slice(head.length).reduce((a, g) => a + g.total, 0);
  if (rest > 0) slices.push({ id: "other", name: "غيرها", total: rest, color: OTHER });
  return slices;
}

function Donut({
  slices,
  total,
  picked,
  onPick,
}: {
  slices: ReturnType<typeof slicesOf>;
  total: number;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const shown = slices.find((s) => s.id === picked) ?? slices[0]!;
  let from = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 160 160" role="img" aria-label="على شو انصرف راتبك">
        {slices.map((s) => {
          const length = (s.total / total) * RING;
          const at = from;
          from += length;
          return (
            <circle
              key={s.id}
              cx="80"
              cy="80"
              r="62"
              fill="none"
              stroke={s.color}
              strokeWidth={s.id === shown.id ? 26 : 18}
              strokeDasharray={`${Math.max(1, length - 2)} ${RING}`}
              strokeDashoffset={-at}
              transform="rotate(-90 80 80)"
              onClick={() => onPick(s.id)}
            />
          );
        })}
      </svg>
      <div>
        <span>{shown.name}</span>
        <strong>{Math.round((shown.total / total) * 100)}%</strong>
        <small>{money(shown.total)}</small>
      </div>
    </div>
  );
}

/** Spending month by month, oldest on the right, against the salary. */
function Trend({
  months,
  picked,
  budget,
  onPick,
}: {
  months: Month[];
  picked: string;
  budget: number;
  onPick: (key: string) => void;
}) {
  const shown = months.slice(0, 6); // one more is fetched to compare the oldest with
  const top = Math.max(budget, ...shown.map((m) => m.total), 1);
  const at = months.findIndex((m) => m.key === picked);
  const now = months[at];
  const before = months[at + 1];
  const diff = now && before ? now.total - before.total : 0;
  const name = (key: string) => monthLabel(key).split(" ")[0];
  return (
    <div className="report-chart">
      <h3>شهر بشهر</h3>
      {before && (
        <p>
          {Math.round(diff) === 0
            ? `زي ${name(before.key)}`
            : `${diff < 0 ? "أقل" : "أكتر"} من ${name(before.key)} بـ ${money(Math.abs(diff))}`}
          {now?.current && " لحد هسه"}
        </p>
      )}
      <div className="trend">
        {budget > 0 && (
          <span style={{ top: `${20 + (1 - budget / top) * 100}px` }} aria-hidden="true" />
        )}
        {[...shown].reverse().map((m) => (
          <button
            type="button"
            key={m.key}
            aria-pressed={m.key === picked}
            aria-label={`${monthLabel(m.key)}: ${money(m.total)}`}
            onClick={() => onPick(m.key)}
          >
            <b>{Math.round(m.total)}</b>
            <em>
              <i
                className={budget > 0 && m.total > budget ? "over" : ""}
                style={{ height: `${(m.total / top) * 100}%` }}
              />
            </em>
            <small>{name(m.key)}</small>
          </button>
        ))}
      </div>
      {budget > 0 && <p className="trend-key">الخط المقطّع: راتبك</p>}
    </div>
  );
}

// One screen for "where did it go": a month at a time, by group.
export function Report() {
  const state = useMonth();
  const [months, setMonths] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [data, setData] = useState<Month | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // bumps when something was added or edited
  const [trend, setTrend] = useState<Month[]>([]);

  useEffect(() => {
    const open = async (e: Event) => {
      setMonths(await w().reportMonths());
      setAt(0);
      setOpenId((e as CustomEvent).detail ?? null);
      setVersion((v) => v + 1);
      markTab(true);
    };
    const close = () => {
      setMonths([]);
      setData(null);
      markTab(false);
    };
    const changed = () => setVersion((v) => v + 1);
    window.addEventListener("flowance:report", open);
    window.addEventListener("flowance:report-close", close);
    window.addEventListener("flowance:changed", changed);
    return () => {
      window.removeEventListener("flowance:report", open);
      window.removeEventListener("flowance:report-close", close);
      window.removeEventListener("flowance:changed", changed);
    };
  }, []);

  useEffect(() => {
    if (months[at]) void w().monthReport(months[at]).then(setData);
  }, [months, at, version]);

  // the six months ending at, or around, the one on screen
  const from = Math.max(0, at - 5);
  useEffect(() => {
    void Promise.all(months.slice(from, from + 7).map((key) => w().monthReport(key))).then(
      setTrend,
    );
  }, [months, from, version]);

  const total = useTween(data?.total ?? 0);
  const [layout] = useLayout("report");

  if (!months.length || !data) return null;
  const left = reportLeft(data, data.current);
  const slices = data.total > 0 ? slicesOf(data.groups) : [];
  const colorOf = (id: string) => slices.find((s) => s.id === id)?.color ?? OTHER;

  // each part on its own, so they can be put in the order the user picked
  const blocks: Record<string, ReactNode> = {
    total: (
      <div className="report-total">
        <span>صرفت</span>
        <strong>
          {money(total)} <small>JOD</small>
        </strong>
        {data.budget > 0 && (
          <dl className="report-math">
            <div>
              <dt>راتب</dt>
              <dd>{money(data.budget)}</dd>
            </div>
            <div>
              <dt>ناقص اللي صرفته</dt>
              <dd>{money(data.total)}</dd>
            </div>
            {data.current && data.due > 0 && (
              <div>
                <dt>ناقص اللي لسا عليك</dt>
                <dd>{money(data.due)}</dd>
              </div>
            )}
            {data.current && data.keep > 0 && (
              <div>
                <dt>ناقص الادخار اللي لسا ما حطيته</dt>
                <dd>{money(data.keep)}</dd>
              </div>
            )}
            <div className="sum">
              <dt>{left < 0 ? "زدت عن راتبك" : data.current ? "باقي معك" : "وفّرت"}</dt>
              <dd>{money(Math.abs(left))}</dd>
            </div>
          </dl>
        )}
        <div className="report-split">
          <p>
            التزامات دفعتها<b>{money(data.bills)}</b>
          </p>
          <p>
            مصاريف يومية<b>{money(data.daily)}</b>
          </p>
        </div>
      </div>
    ),
    trend: months.length > 1 && trend.length > 1 && (
        <Trend
          months={trend}
          picked={months[at]!}
          budget={data.budget}
          onPick={(key) => setAt(months.indexOf(key))}
        />
      ),
    groups: (
      <>
        <h2>على شو؟</h2>
        {!data.groups.length && <p className="report-empty">ما في إشي مسجّل بهالشهر</p>}
        {slices.length > 0 && (
          <div className="report-chart">
            <Donut slices={slices} total={data.total} picked={openId} onPick={setOpenId} />
          </div>
        )}
        <ul>
          {data.groups.map((group) => (
            <li key={group.id} style={{ ["--c" as any]: colorOf(group.id) }}>
              <button
                type="button"
                className="report-group"
                aria-expanded={openId === group.id}
                onClick={() => setOpenId(openId === group.id ? null : group.id)}
              >
                <i />
                <span>{group.name}</span>
                <b>{money(group.total)}</b>
                <small>{Math.round((group.total / data.total) * 100)}%</small>
                <em style={{ width: `${(group.total / data.total) * 100}%` }} />
              </button>
              {openId === group.id &&
                group.items.map((item) => (
                  <div className="report-item" key={item.id}>
                    <span>
                      {item.name}
                      <small>{item.bill ? "التزام" : w().dayLabel(item.date)}</small>
                    </span>
                    <b>{money(item.amount)}</b>
                    {!item.bill && (
                      <button type="button" onClick={() => w().pickDailyGroup(item.id)}>
                        غيّر البند
                      </button>
                    )}
                  </div>
                ))}
            </li>
          ))}
        </ul>
      </>
    ),
  };

  return (
    <div className="report" role="region" aria-label="وين راحت مصاريك">
      <PageHeader title="وين راحت؟" sub="راتبك على شو انصرف" />

      <div className="report-month">
        <button
          type="button"
          aria-label="الشهر اللي قبل"
          disabled={at >= months.length - 1}
          onClick={() => setAt(at + 1)}
        >
          <ChevronRight />
        </button>
        <label className="period-name">
          <b>{salaryLabel(months[at]!, payDay(state ?? undefined))} ▾</b>
          <select
            aria-label="اختار الشهر"
            value={months[at]}
            onChange={(e) => setAt(months.indexOf(e.target.value))}
          >
            {months.map((key) => (
              <option key={key} value={key}>
                {salaryLabel(key, payDay(state ?? undefined))}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-label="الشهر اللي بعد"
          disabled={at === 0}
          onClick={() => setAt(at - 1)}
        >
          <ChevronLeft />
        </button>
      </div>

      {layout.order
        .filter((id) => !layout.off.includes(id))
        .map((id) => (
          <Fragment key={id}>{blocks[id]}</Fragment>
        ))}

      <div className="report-links">
        <button type="button" onClick={() => w().openYearAnalysis()}>
          ملخص السنة
        </button>
        <button type="button" onClick={() => w().openHistorySheet()}>
          الشهور المحفوظة
        </button>
      </div>
    </div>
  );
}
