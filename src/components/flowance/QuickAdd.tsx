/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";

// Name suggestions, not categories: anything can be typed. These only fill the gap for a new user.
const COMMON = ["قهوة", "أكل", "بنزين", "سوبرماركت", "مواصلات", "فواتير"];
const BILLS = ["الإيجار", "كهرباء", "مي", "إنترنت", "قسط"];

// the user's own most used names first
function suggestions() {
  const uses = new Map<string, number>();
  for (const it of (window as any).dailyItems()) {
    if (it.name) uses.set(it.name, (uses.get(it.name) ?? 0) + 1);
  }
  const mine = [...uses].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  return [...new Set([...mine, ...COMMON])].slice(0, 6);
}

// stable, so it runs once; preventScroll stops iOS shoving the page around
const focus = (el: HTMLInputElement | null) => el?.focus({ preventScroll: true });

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
            <div className="add-head">
              <button type="button" className="add-cancel" onClick={close}>
                إلغاء
              </button>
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
              <button type="submit" className="add-save" disabled={!amount.trim()}>
                {due ? "أضف" : "سجّل"}
              </button>
            </div>

            <label className="add-amount">
              <input
                ref={focus}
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
              placeholder="على شو؟ اكتب أي إشي"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="add-chips">
              {(due ? BILLS : suggestions()).map((c) => (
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
          </form>
        </div>
      )}
    </>
  );
}
