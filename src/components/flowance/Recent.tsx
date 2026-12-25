import { dayKey, dayLabel, homeSummary, money } from "@/core/ledger";
import { h } from "@/lib/flowance-runtime";
import { useMonth } from "@/lib/month-store";

/** The last three things you paid for, on the home screen. A row swipes to delete (see the engine). */
export function Recent() {
  const state = useMonth();
  const now = new Date();
  const rows = state ? homeSummary(state, state.daily ?? [], now).recent : [];

  return (
    <button type="button" className="recent" hidden={!rows.length} onClick={h(`setMode('daily')`)}>
      <span className="recent-head">
        <b>آخر مصاريفك</b>
        <span>الكل</span>
      </span>
      <span className="recent-list">
        {rows.map((spend) => (
          <span className="recent-row" data-id={spend.id} key={spend.id}>
            <span className="recent-name">
              {spend.name || "مصروف"}
              <small>{spend.date === dayKey(now) ? "اليوم" : dayLabel(spend.date)}</small>
            </span>
            <b>{money(spend.amount)}</b>
          </span>
        ))}
      </span>
    </button>
  );
}
