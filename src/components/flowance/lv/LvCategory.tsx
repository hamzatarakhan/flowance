/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { LvItem, type LvItemData } from "./LvItem";
import { SpendRows, type SpendRow } from "./SpendRows";

const g = (): any => window as any;

export interface LvCatData {
  id: string;
  color: string;
  label: string;
  items: LvItemData[];
  total: number;
  section?: string;
  spends?: SpendRow[];
  dec: number;
  isMisc: boolean;
}

export function LvCategory({ cat }: { cat: LvCatData }) {
  const w = g();
  const [open, setOpen] = useState(false);
  const { id, color, label, items, total, spends = [], dec, isMisc } = cat;
  // open while something in it is unpaid, so the tick is in sight; it stays open once you tick it
  const [toggled, setExpanded] = useState<boolean | null>(null);
  const due = items.some((r) => !r.paid);
  if (due && toggled === null) setExpanded(true);
  const shown = toggled ?? due;
  const spent = spends.reduce((a, s) => a + s.amount, 0);
  const paidCnt = items.filter((r) => r.paid).length;
  const paidPct = items.length > 0 ? Math.round((paidCnt / items.length) * 100) : 0;
  const allPaid = items.length > 0 && paidCnt === items.length;
  const currency = isMisc ? "USD" : "JOD";

  return (
    <div className="lv-cat" data-catid={id} style={{ ["--cat-color" as any]: color }}>
      <div
        className={"lv-cat-head" + (open ? " open" : "")}
        onClick={(e) => {
          const at = e.target as HTMLElement;
          if (at.closest("button, input, .lv-actions")) return;
          // on an open group the name renames
          if (shown && at.closest(".lv-cat-name")) return;
          setExpanded(!shown);
        }}
      >
        <span className="lv-cat-tile" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
        </span>

        <div
          className="lv-cat-text"
          role="button"
          tabIndex={0}
          aria-expanded={shown}
          onKeyDown={(e) => e.key === "Enter" && setExpanded(!shown)}
        >
          <span
            className="lv-cat-name"
            onClick={() => shown && w.editCatTitle(isMisc ? "misc" : id)}
          >
            {label}
          </span>
          <small className="lv-cat-paid">
            {items.length > 0
              ? allPaid
                ? "✓ كل التزاماتها مدفوعة"
                : `${paidCnt} من ${items.length} التزام مدفوع`
              : spent
                ? "مصاريف يومية"
                : "لا يوجد بنود"}
            <i className="lv-chev" aria-hidden="true" />
          </small>
        </div>

        <span className="lv-cat-total">
          {items.length > 0 || spent
            ? `${w.f ? w.f(total + spent, dec) : total + spent} ${currency}`
            : "—"}
        </span>

        <button
          className="lv-cat-add"
          title="سجّل بهالمجموعة"
          aria-label="سجّل بهالمجموعة"
          onClick={() =>
            window.dispatchEvent(new CustomEvent("flowance:add", { detail: { id, name: label } }))
          }
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>

        <button
          className="lv-more"
          aria-label="خيارات المجموعة"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <circle cx="5" cy="12" r="1.9" />
            <circle cx="12" cy="12" r="1.9" />
            <circle cx="19" cy="12" r="1.9" />
          </svg>
        </button>

        <div className="lv-actions">
          <button
            className={"lv-cat-chkall" + (allPaid ? " all-done" : "")}
            style={{ display: items.length > 0 ? "" : "none" }}
            onClick={() => w.toggleAllPaid(id)}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="2 8 6 12 14 4" />
            </svg>
            {allPaid ? "إلغاء التحديد" : "الكل مدفوع"}
          </button>

          {!isMisc && (
            <button className="lv-cat-section" onClick={() => w.pickSection(id)}>
              انقل لقسم
            </button>
          )}

          {!isMisc && (
            <button className="lv-cat-del" onClick={() => w.deleteCategory(id)}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <polyline points="2 4 14 4" />
                <path d="M12 4l-.8 9H4.8L4 4" />
                <path d="M6.5 4V3h3v1" />
              </svg>
              حذف
            </button>
          )}

          {!isMisc && (
            <span className="lv-cat-drag">
              <svg viewBox="0 0 16 16" fill="currentColor">
                <circle cx="5" cy="3.5" r="1.2" />
                <circle cx="11" cy="3.5" r="1.2" />
                <circle cx="5" cy="8" r="1.2" />
                <circle cx="11" cy="8" r="1.2" />
                <circle cx="5" cy="12.5" r="1.2" />
                <circle cx="11" cy="12.5" r="1.2" />
              </svg>
              ترتيب
            </span>
          )}
        </div>
      </div>

      <div className="lv-paid-bar">
        <div className="lv-paid-fill" style={{ width: paidPct + "%" }} />
      </div>

      <div className="lv-items-wrap" hidden={!shown}>
        {items.length > 0 && <p className="lv-part">التزامات، علّم لما تدفع</p>}
        {items.map((item) => (
          <LvItem key={item.id} item={item} catId={id} dec={dec} />
        ))}
        {spends.length > 0 && items.length > 0 && <p className="lv-part">مصاريف هالشهر</p>}
        <SpendRows rows={spends} more={id} />
        <button
          type="button"
          className="lv-add-due"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("flowance:add", { detail: { id, name: label, due: true } }),
            )
          }
        >
          + إشي لسا ما دفعته
        </button>
      </div>
    </div>
  );
}
