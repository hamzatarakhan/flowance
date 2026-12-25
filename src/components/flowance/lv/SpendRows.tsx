/* eslint-disable @typescript-eslint/no-explicit-any */
import { dayKey, dayLabel, money } from "@/core/ledger";

export type SpendRow = { id: string; name: string; amount: number; date: string };

/** This month's spends. A tap files a row under another group; a swipe deletes it (see the engine). */
export function SpendRows({ rows, more }: { rows: SpendRow[]; more: string }) {
  const today = dayKey(new Date());
  return (
    <>
      {rows.slice(0, 4).map((spend) => (
        <button
          type="button"
          className="recent-row"
          data-id={spend.id}
          key={spend.id}
          onClick={() => (window as any).pickDailyGroup(spend.id)}
        >
          <span className="recent-name">
            {spend.name}
            <small>{spend.date === today ? "اليوم" : dayLabel(spend.date)} · مدفوع</small>
          </span>
          <b>{money(spend.amount)}</b>
        </button>
      ))}
      {rows.length > 4 && (
        <button
          type="button"
          className="lv-spent"
          onClick={() => window.dispatchEvent(new CustomEvent("flowance:report", { detail: more }))}
        >
          <span>كل المصاريف ({rows.length})</span>
        </button>
      )}
    </>
  );
}
