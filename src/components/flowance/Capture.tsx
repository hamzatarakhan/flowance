/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";

type Entry = { name: string; amount: number; bill: boolean; undo: () => void };
type Summary = {
  today: number;
  left: number | null;
  due: { id: string; name: string; amount: number }[];
};

const money = (n: number) => n.toFixed(3);
const w = () => window as any;

// The first thing on open: the app exists to record what you spent, so ask for exactly that.
export function Capture() {
  const [open, setOpen] = useState(false);
  const [mic, setMic] = useState<"idle" | "listening" | "thinking">("idle");
  const [text, setText] = useState("");
  const [saved, setSaved] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [sum, setSum] = useState<Summary | null>(null);
  const refresh = () => setSum(w().captureSummary());

  useEffect(() => {
    const show = () => {
      setSaved([]);
      setError("");
      refresh();
      setOpen(true);
    };
    // a home-screen app resumes without reloading: ask again after it has been away
    let hiddenAt = 0;
    const back = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 10 * 60_000) {
        if (!document.querySelector(".tour, .confirm-overlay")) show();
      }
    };
    window.addEventListener("flowance:capture", show);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener("flowance:capture", show);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);

  if (!open) return null;

  const add = (entries: Entry[]) => {
    setSaved((old) => [...entries, ...old]);
    setError("");
    refresh();
    navigator.vibrate?.(12);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const items = w().parseExpenseLine(text);
    if (!items.length) return setError("اكتب المبلغ مع الاسم، مثلاً: قهوة 2.5");
    add(w().captureSave(items));
    setText("");
  };

  const talk = async () => {
    setError("");
    if (mic === "idle") {
      if (await w().captureRecordStart()) setMic("listening");
      return;
    }
    setMic("thinking");
    try {
      add(await w().captureRecordStop());
    } catch (e) {
      setError((e as Error).message);
    }
    setMic("idle");
  };

  const close = () => {
    if (mic === "listening") w().captureRecordCancel();
    setMic("idle");
    setText("");
    setOpen(false);
  };

  return (
    <div className="capture" role="dialog" aria-label="تسجيل مصروف">
      <div className="capture-head">
        <div>
          <span>
            {new Date().toLocaleDateString("ar-EG-u-nu-latn", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </span>
          <h1>شو صرفت اليوم؟</h1>
        </div>
        <button type="button" className="capture-skip" onClick={close}>
          {saved.length ? "خلصت" : "ادخل التطبيق"}
        </button>
      </div>

      {sum && (
        <p className="capture-sum">
          صرفت اليوم <b>{money(sum.today)}</b>
          {sum.left !== null && (
            <>
              {" "}
              · باقي معك <b>{money(sum.left)}</b>
            </>
          )}
        </p>
      )}

      <div className={"capture-stage " + mic}>
        <div className="orb-wrap">
          <button
            type="button"
            className="orb"
            onClick={talk}
            disabled={mic === "thinking"}
            aria-label={mic === "listening" ? "إيقاف التسجيل" : "احكي مصروفك"}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {mic === "listening" ? (
                <rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" />
              ) : (
                <>
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </>
              )}
            </svg>
          </button>
        </div>
        <p aria-live="polite">
          {mic === "idle" && "اكبس واحكي: «قهوة دينارين»"}
          {mic === "listening" && "بسمعك… اكبس لما تخلص"}
          {mic === "thinking" && "عم بفهم عليك…"}
        </p>
      </div>

      {error && <p className="capture-error">{error}</p>}

      {saved.length > 0 && (
        <ul className="capture-saved">
          {saved.slice(0, 3).map((entry, i) => (
            <li key={saved.length - i}>
              <span>
                ✓ {entry.name} <b>{money(entry.amount)}</b>
                {entry.bill && <small>انحسب من التزاماتك</small>}
              </span>
              <button
                type="button"
                onClick={() => {
                  entry.undo();
                  setSaved((old) => old.filter((x) => x !== entry));
                  refresh();
                }}
              >
                تراجع
              </button>
            </li>
          ))}
        </ul>
      )}

      {!saved.length && !!sum?.due.length && (
        <div className="capture-due">
          <span>دفعت إشي من اللي عليك؟</span>
          <div>
            {sum.due.map((bill) => (
              <button type="button" key={bill.id} onClick={() => add(w().captureSave([bill]))}>
                {bill.name} <b>{bill.amount}</b>
              </button>
            ))}
          </div>
        </div>
      )}

      <form className="capture-line" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="أو اكتب: قهوة 2.5"
          aria-label="المصروف والمبلغ"
          enterKeyHint="done"
        />
        <button type="submit" disabled={!text.trim()}>
          سجّل
        </button>
      </form>
    </div>
  );
}
