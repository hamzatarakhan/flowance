/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";

const CHIPS = ["قهوة", "أكل", "بنزين", "سوبرماركت", "مواصلات", "فواتير"];

// The + button: one sheet for every way of recording money.
export function QuickAdd() {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [due, setDue] = useState(false);
  const [monthly, setMonthly] = useState(true);
  const w = () => window as any;

  const close = () => {
    setOpen(false);
    setAmount("");
    setName("");
    setDue(false);
    setMonthly(true);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (w().addExpense(name, amount, due, monthly)) close();
  };

  return (
    <>
      <button
        type="button"
        className="quickadd-fab"
        aria-label="تسجيل مصروف"
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {open && (
        <div className="confirm-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
          <form className="confirm-sheet add-sheet" onSubmit={save}>
            <div className="scan-tabs">
              <button
                type="button"
                className={"scan-tab" + (due ? "" : " active")}
                onClick={() => setDue(false)}
              >
                صرفته
              </button>
              <button
                type="button"
                className={"scan-tab" + (due ? " active" : "")}
                onClick={() => setDue(true)}
              >
                لسا عليّ
              </button>
            </div>

            <label className="add-amount">
              <input
                autoFocus
                inputMode="decimal"
                dir="ltr"
                placeholder="0"
                aria-label="المبلغ"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <span>JOD</span>
            </label>

            <input
              className="add-name"
              placeholder="على شو؟"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="add-chips">
              {CHIPS.map((c) => (
                <button
                  type="button"
                  key={c}
                  className={name === c ? "on" : ""}
                  onClick={() => setName(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            {due && (
              <label className="add-monthly">
                بيتكرر كل شهر
                <input
                  type="checkbox"
                  checked={monthly}
                  onChange={(e) => setMonthly(e.target.checked)}
                />
              </label>
            )}

            <button className="scan-apply-btn" type="submit" disabled={!amount.trim()}>
              {due ? "أضفه للي عليّ" : "سجّل المصروف"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
