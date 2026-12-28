import type { CSSProperties } from "react";
import {
  cycleKey,
  dailyAllowance,
  dayKey,
  homeSummary,
  money,
  payDay,
  salaryLabel,
  sectionSummary,
  spentIn,
} from "@/core/ledger";
import { daysText } from "@/core/nudges";
import { h } from "@/lib/flowance-runtime";
import { useMonth } from "@/lib/month-store";
import { useTween } from "@/lib/use-tween";

const PACE = { ok: "وضعك تمام", fast: "صرفك سريع", over: "خلص الراتب" };

export function BudgetCard() {
  const state = useMonth();
  const home = state && homeSummary(state, state.daily ?? [], new Date());

  let label = "باقي معك";
  let amount = 0;
  let day = 0; // what can be spent today
  let days = 0;
  let note = "";
  let over = false;
  if (home && home.left === null) {
    label = "صرفت هالشهر";
    amount = home.spent;
    note = "اكبس هون وحط راتبك";
  } else if (home && home.left !== null) {
    const { left, owed } = home;
    over = left < 0;
    const after = [owed > 0 && "اللي عليك", home.reserved > 0 && "الادخار"]
      .filter(Boolean)
      .join(" و");
    label = over ? "صرفت زيادة عن راتبك" : after ? "باقي معك بعد " + after : "باقي معك";
    amount = Math.abs(left);
    const { daysLeft, perDay } = dailyAllowance(left, new Date(), payDay(state ?? undefined));
    day = over ? 0 : perDay;
    days = daysLeft;
    note = over
      ? `ولسا باقي ${daysText(daysLeft)} على ${state?.payDates || Number(state?.payday) > 1 ? "الراتب الجاي" : "آخر الشهر"}`
      : `بتقدر تصرف ${money(perDay)} JOD باليوم ${state?.payDates || Number(state?.payday) > 1 ? "لحد الراتب الجاي" : "لآخر الشهر"} (${daysText(daysLeft)})`;
  }

  const number = money(useTween(amount));

  // the last seven days, today last
  const week = Array.from({ length: 7 }, (_, i) => {
    const at = new Date();
    at.setDate(at.getDate() - (6 - i));
    return {
      name: at.toLocaleDateString("ar", { weekday: "narrow" }),
      spent: spentIn(state?.daily ?? [], dayKey(at)),
    };
  });
  const tallest = Math.max(1, day, ...week.map((d) => d.spent));
  // up to three sections as rings; with none, the salary is the one ring
  const sections = state
    ? sectionSummary(
        state,
        state.daily ?? [],
        cycleKey(new Date(), payDay(state)),
      )
        .filter((x) => x.amount > 0)
        .slice(0, 3)
    : [];
  const rings = sections.length
    ? sections.map((x) => ({
        name: x.name,
        percent: Math.min(100, (x.used / x.amount) * 100),
        over: x.used > x.amount,
        note: `${x.used > x.amount ? "زدت" : "باقي"} ${money(Math.abs(x.amount - x.used))}`,
      }))
    : [{ name: "انصرف", percent: home?.usedPercent ?? 0, over, note: `باقي ${number}` }];
  const sum = [
    ["راتبك", home?.budget ?? 0, ""],
    ["صرفت", home?.paidOut ?? 0, "−"],
    ["لسا عليك", home?.owed ?? 0, "−"],
    ["للادخار", home?.reserved ?? 0, "−"],
  ] as const;
  const full = home?.budget ? Math.max(0, ((home.left ?? 0) / home.budget) * 100) : 0;

  return (
    <div className={"budget-card" + (home?.budget ? " has-budget" : "")} style={{ "--used": home?.paidPercent ?? 0 } as CSSProperties}>
      <div className="budget-top">
        <span className="budget-title">
          راتب <span>{state?.month_key ? salaryLabel(state.month_key, payDay(state)) : ""}</span>
        </span>
        <button
          type="button"
          className="budget-amt-wrap"
          onClick={h(`editBudget()`)}
          aria-label="تعديل الراتب"
        >
          <span className="budget-target">
            {home ? (home.budget > 0 ? `${money(home.budget)} JOD` : "حط راتبك") : ""}
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
      </div>

      {/* With no budget yet, the whole number area opens the editor, not just the small pencil. */}
      <div className="budget-hero" onClick={h(`if (!(S.budget > 0)) editBudget()`)}>
        <span className="budget-hero-lbl">
          {label}
          {home?.pace && <b className={"budget-state " + home.pace}>{PACE[home.pace]}</b>}
        </span>
        <div className="budget-hero-row">
          <span className={"budget-hero-num" + (over ? " over" : "")}>{number}</span>
          <span className="budget-hero-cur">JOD</span>
        </div>
        <span className="budget-hero-daily">{note}</span>
      </div>

      {/* other designs of the card (خصّص التطبيق); the stylesheet shows the chosen one */}
      <div className={"budget-ring" + (over ? " over" : "")} aria-hidden="true">
        <b>{Math.round(home?.paidPercent ?? 0)}%</b>
        <span>انصرف</span>
      </div>
      <div className="budget-split">
        <div>
          <span>صرفت</span>
          <b>{money(home?.paidOut ?? 0)}</b>
        </div>
        <div>
          <span>{over ? "زيادة" : "باقي"}</span>
          <b>{number}</b>
        </div>
      </div>
      <div className="budget-day">
        <span>بتقدر تصرف باليوم</span>
        <b>{money(day)}</b>
        <span>
          {over ? "صرفت زيادة عن راتبك" : `باقي معك ${number}`}
          {days > 0 && ` · ${daysText(days)}`}
        </span>
      </div>

      <div className="budget-rings">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {rings.map((ring, i) => (
            <g key={ring.name} className={"ring-" + i + (ring.over ? " over" : "")}>
              <circle cx="60" cy="60" r={52 - i * 15} />
              <circle
                cx="60"
                cy="60"
                r={52 - i * 15}
                pathLength="100"
                strokeDasharray={`${ring.percent} 100`}
              />
            </g>
          ))}
        </svg>
        <ul>
          {rings.map((ring, i) => (
            <li key={ring.name} className={"ring-" + i + (ring.over ? " over" : "")}>
              <span>{ring.name}</span>
              <b>{ring.note}</b>
            </li>
          ))}
        </ul>
      </div>
      <div className={"budget-gauge" + (over ? " over" : "")}>
        <i aria-hidden="true" />
        <div>
          <span>{over ? "صرفت زيادة" : "باقي معك"}</span>
          <b>{number}</b>
          <span>انصرف {Math.round(home?.paidPercent ?? 0)}% من راتبك</span>
        </div>
      </div>
      <div className="budget-week">
        <p>
          بتقدر تصرف باليوم <b>{money(day)}</b>
        </p>
        <ol style={{ "--day": day / tallest } as CSSProperties}>
          {week.map((d, i) => (
            <li key={i} className={day > 0 && d.spent > day ? "over" : ""}>
              <b>{d.spent > 0 ? Math.round(d.spent * 10) / 10 : ""}</b>
              <i style={{ "--h": d.spent / tallest } as CSSProperties} />
              <span>{d.name}</span>
            </li>
          ))}
        </ol>
      </div>
      <dl className="budget-sum">
        {sum
          .filter(([, value, sign]) => !sign || value > 0)
          .map(([name, value, sign]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd dir="ltr">
                {sign}
                {money(value)}
              </dd>
            </div>
          ))}
        <div className="total">
          <dt>{over ? "زيادة عن راتبك" : "باقي معك"}</dt>
          <dd dir="ltr">{number}</dd>
        </div>
      </dl>
      <div className={"budget-tank" + (over ? " over" : "")}>
        <i style={{ "--full": full } as CSSProperties} aria-hidden="true" />
        <span>{over ? "صرفت زيادة" : "باقي معك"}</span>
        <b>{number}</b>
        <span>{over ? "الخزان فاضي" : `${Math.round(full)}% من راتبك`}</span>
      </div>

      <div className="track">
        {/* solid: paid and spent; faint: what is still owed on top of it */}
        <div className="fill owed" style={{ width: `${home?.usedPercent ?? 0}%` }} />
        <div
          className={"fill" + (over ? " over" : "")}
          style={{ width: `${home?.paidPercent ?? 0}%` }}
        />
      </div>
      {!!home?.budget && (
        <p className="budget-of">
          صرفت <b>{money(home.paidOut)}</b> من {money(home.budget)} ·{" "}
          <bdi dir="ltr">{Math.round((home.paidOut / home.budget) * 100)}%</bdi>
        </p>
      )}
      {/* a salary with no fixed day: its month starts when it is recorded here */}
      {state?.payDates && (
        <button type="button" className="budget-arrived" onClick={h(`salaryArrived()`)}>
          {Date.now() - +new Date(state.payDates.at(-1)!) > 25 * 864e5
            ? "نزل راتبك؟ اكبس هون"
            : "نزل الراتب"}
        </button>
      )}
    </div>
  );
}
