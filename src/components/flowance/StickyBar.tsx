import { homeSummary, money } from "@/core/ledger";
import { useMonth } from "@/lib/month-store";

export function StickyBar() {
  const state = useMonth();
  const home = state && homeSummary(state, state.daily ?? [], new Date());

  return (
    <div className="sticky-bar">
      <div className="sticky-stat">
        <span className="sticky-label">صرفت اليوم</span>
        <span className="sticky-amount">{money(home?.today ?? 0)}</span>
      </div>
      <div className="sticky-stat">
        <span className="sticky-label">صرفت هالشهر</span>
        <span className="sticky-amount">{money(home?.paidOut ?? 0)}</span>
      </div>
      <div className="sticky-stat">
        <span className="sticky-label">لسا عليك</span>
        <span className="sticky-amount neg">{money(home?.owed ?? 0)}</span>
      </div>
    </div>
  );
}
