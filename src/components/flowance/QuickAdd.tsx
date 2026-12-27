/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Camera, ClipboardPaste, Mic, Pencil } from "lucide-react";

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

const dayKey = (back: number) => {
  const d = new Date();
  d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// stable, so it runs once; preventScroll stops iOS shoving the page around
const focus = (el: HTMLInputElement | null) => el?.focus({ preventScroll: true });

// The + button: every way of recording money fans out of it; typing opens the sheet.
export function QuickAdd() {
  const [open, setOpen] = useState(false);
  const [fan, setFan] = useState<"" | "open" | "closing">("");
  const fold = useRef<ReturnType<typeof setTimeout> | null>(null);
  // the ways stay on screen long enough to fold back into the button
  const toggleFan = (next: boolean) => {
    if (fold.current) clearTimeout(fold.current);
    setFan(next ? "open" : "closing");
    if (!next) fold.current = setTimeout(() => setFan(""), 280);
  };
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [due, setDue] = useState(false);
  const [monthly, setMonthly] = useState(true);
  // set when opened from a group's own +
  const [group, setGroup] = useState<{ id: string; name: string } | null>(null);
  // empty means today
  const [date, setDate] = useState("");
  const w = () => window as any;

  useEffect(() => {
    const show = (e: Event) => {
      const from = (e as CustomEvent).detail;
      setGroup(from);
      setDue(!!from?.due);
      setOpen(true);
    };
    window.addEventListener("flowance:add", show);
    return () => window.removeEventListener("flowance:add", show);
  }, []);

  const close = () => {
    setOpen(false);
    setAmount("");
    setName("");
    setDue(false);
    setMonthly(true);
    setGroup(null);
    setDate("");
  };
  // top to bottom, so the voice sits nearest the thumb
  const ways = [
    ["اكتب بإيدك", Pencil, () => setOpen(true)],
    ["الصق مصاريفك من النوتس", ClipboardPaste, () => w().openScanSheet("txt")],
    ["صوّر الفاتورة", Camera, () => w().openScanSheet("img")],
    ["احكي المصروف", Mic, () => window.dispatchEvent(new Event("flowance:capture"))],
  ] as const;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (w().addExpense(name, amount, due, monthly, group?.id, date || undefined)) close();
  };

  return (
    <>
      {fan && (
        <>
          <div
            className={"fab-shade" + (fan === "closing" ? " closing" : "")}
            onClick={() => toggleFan(false)}
          />
          <div className={"fab-fan" + (fan === "closing" ? " closing" : "")} role="menu">
            {ways.map(([label, Icon, run], i) => (
              <button
                type="button"
                role="menuitem"
                key={label}
                style={{ "--i": ways.length - 1 - i } as CSSProperties}
                onClick={() => {
                  toggleFan(false);
                  run();
                }}
              >
                <i>
                  <Icon aria-hidden="true" />
                </i>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <button
        type="button"
        className={"quickadd-fab" + (fan === "open" ? " open" : "")}
        aria-label="تسجيل مصروف"
        aria-expanded={fan === "open"}
        onClick={() => toggleFan(fan !== "open")}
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

            {group && (
              <p className="add-group">
                ببند <b>{group.name}</b>
              </p>
            )}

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

            {!due && (
              <div className="add-chips add-date" role="group" aria-label="التاريخ">
                {(
                  [
                    ["", "اليوم"],
                    [dayKey(1), "امبارح"],
                  ] as [string, string][]
                ).map(([key, label]) => (
                  <button
                    type="button"
                    key={label}
                    className={date === key ? "on" : ""}
                    aria-pressed={date === key}
                    onClick={() => setDate(key)}
                  >
                    {label}
                  </button>
                ))}
                <label className={date && date !== dayKey(1) ? "on" : ""}>
                  {date && date !== dayKey(1) ? date.split("-").reverse().join("/") : "يوم تاني"}
                  <input
                    type="date"
                    max={dayKey(0)}
                    value={date}
                    aria-label="يوم تاني"
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    onChange={(e) => setDate(e.target.value === dayKey(0) ? "" : e.target.value)}
                  />
                </label>
              </div>
            )}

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
              {due ? "ضيفه للي عليّ" : "سجّل المصروف"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
