import type { CSSProperties } from "react";
import { dailyAllowance, homeSummary, money, payDay, salaryLabel } from "@/core/ledger";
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

  return (
    <div className="budget-card" style={{ "--used": home?.paidPercent ?? 0 } as CSSProperties}>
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
        <span>بتقدر تصرف اليوم</span>
        <b>{money(day)}</b>
        <span>
          {over ? "صرفت زيادة عن راتبك" : `باقي معك ${number}`}
          {days > 0 && ` · ${daysText(days)}`}
        </span>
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
