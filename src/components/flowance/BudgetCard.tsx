import { dailyAllowance, homeSummary, money, monthLabel } from "@/core/ledger";
import { h } from "@/lib/flowance-runtime";
import { useMonth } from "@/lib/month-store";

const days = (n: number) => (n === 1 ? "يوم واحد" : n === 2 ? "يومين" : `${n} ${n <= 10 ? "أيام" : "يوم"}`);

export function BudgetCard() {
  const state = useMonth();
  const home = state && homeSummary(state, state.daily ?? [], new Date());

  let label = "باقي معك";
  let number = money(0);
  let note = "";
  let over = false;
  if (home && home.left === null) {
    label = "المصروف هذا الشهر";
    number = money(home.spent);
    note = "اضغط هون وحط راتبك";
  } else if (home && home.left !== null) {
    const { left, owed } = home;
    over = left < 0;
    const after = [owed > 0 && "اللي عليك", home.reserved > 0 && "الادخار"].filter(Boolean).join(" و");
    label = over ? "صرفت زيادة عن راتبك" : after ? "باقي معك بعد " + after : "باقي معك";
    number = money(Math.abs(left));
    const { daysLeft, perDay } = dailyAllowance(left, new Date());
    note = over
      ? `تجاوزت بمقدار ${money(-left)} JOD`
      : `بتقدر تصرف ${money(perDay)} JOD باليوم لآخر الشهر (${days(daysLeft)})`;
  }

  return (
    <div className="budget-card">
      <div className="budget-top">
        <span className="budget-title">
          راتب <span>{state?.month_key ? monthLabel(state.month_key) : ""}</span>
        </span>
        <button type="button" className="budget-amt-wrap" onClick={h(`editBudget()`)} aria-label="تعديل الراتب">
          <span className="budget-target">{home ? `${money(home.budget)} JOD` : ""}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
      </div>

      {/* With no budget yet, the whole number area opens the editor, not just the small pencil. */}
      <div className="budget-hero" onClick={h(`if (!(S.budget > 0)) editBudget()`)}>
        <span className="budget-hero-lbl">{label}</span>
        <div className="budget-hero-row">
          <span className={"budget-hero-num" + (over ? " over" : "")}>{number}</span>
          <span className="budget-hero-cur">JOD</span>
        </div>
        <span className="budget-hero-daily">{note}</span>
      </div>

      <div className="track">
        <div className={"fill" + (over ? " over" : "")} style={{ width: `${home?.usedPercent ?? 0}%` }} />
      </div>
    </div>
  );
}
