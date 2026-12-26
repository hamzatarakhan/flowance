import { PageHeader } from "@/components/flowance/PageHeader";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";

import { monthLabel, reportLeft } from "@/core/ledger";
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

// One screen for "where did it go": a month at a time, by group.
export function Report() {
  const [months, setMonths] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [data, setData] = useState<Month | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // bumps when something was added or edited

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

  if (!months.length || !data) return null;
  const left = reportLeft(data, data.current);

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
          <b>{monthLabel(months[at]!)} ▾</b>
          <select
            aria-label="اختار الشهر"
            value={months[at]}
            onChange={(e) => setAt(months.indexOf(e.target.value))}
          >
            {months.map((key) => (
              <option key={key} value={key}>
                {monthLabel(key)}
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

      <div className="report-total">
        <span>صرفت</span>
        <strong>
          {money(data.total)} <small>JOD</small>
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

      <h2>على شو؟</h2>
      {!data.groups.length && <p className="report-empty">ما في إشي مسجّل بهالشهر</p>}
      <ul>
        {data.groups.map((group) => (
          <li key={group.id} style={{ ["--c" as any]: group.color }}>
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
                      غيّر المجموعة
                    </button>
                  )}
                </div>
              ))}
          </li>
        ))}
      </ul>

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
