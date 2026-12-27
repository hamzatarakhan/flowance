/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type CSSProperties } from "react";
import { PayPanel, Sky } from "./Sky";
import { groupName, sectionOf, sectionsOf } from "@/core/ledger";
import { useMonth } from "@/lib/month-store";

type Entry = {
  id?: string;
  name: string;
  amount: number;
  bill: boolean;
  group?: string;
  suggest?: string | null;
  undo: () => void;
};
type Summary = {
  today: number;
  firstTime: boolean;
  left: number | null;
  due: { id: string; name: string; amount: number }[];
};
type Choice = { key: string; name: string; color: string };

const money = (n: number) => n.toFixed(3);
const w = () => window as any;

// The first thing on open: the app exists to record what you spent, so ask for exactly that.
// Tapping a button must not blur the field first: the layout would jump back and the tap would miss.
const keepFocus = (e: React.MouseEvent) => e.preventDefault();
// iOS scrolls the screen to where the field was before it moved to the top
const toTop = (e: React.FocusEvent) => e.currentTarget.closest(".capture")?.scrollTo(0, 0);

/** " · قسم أساسيات" for the بند a spend was filed under; "" when it sits in no section. */
function sectionLine(month: ReturnType<typeof useMonth>, key: string) {
  const group = month?.cats_order?.find((g) => g.id === key);
  if (!month || !group) return "";
  const sections = sectionsOf(month);
  const id = sectionOf(group, sections, groupName(group, month.labels));
  const name = sections.find((s) => s.id === id)?.name;
  return name ? ` · قسم ${name}` : "";
}

export function Capture() {
  const month = useMonth();
  const [open, setOpen] = useState(false);
  const [mic, setMic] = useState<"idle" | "listening" | "thinking">("idle");
  const [text, setText] = useState("");
  const [heard, setHeard] = useState("");
  // what was said, waiting to be checked
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [sum, setSum] = useState<Summary | null>(null);
  const [salary, setSalary] = useState("");
  const [payday, setPayday] = useState(1);
  const [noSalary, setNoSalary] = useState(false);
  const refresh = () => setSum(w().captureSummary());

  useEffect(() => {
    const show = () => {
      setSaved([]);
      setHeard("");
      setDraft(null);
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

  // a first-time user says what comes in before being asked what went out
  if (sum?.firstTime && sum.left === null && !noSalary) {
    return (
      <div className="capture night salary" role="dialog" aria-label="الراتب">
        <Sky />
        <form
          className="capture-salary"
          onSubmit={(e) => {
            e.preventDefault();
            (document.activeElement as HTMLElement | null)?.blur();
            if (!w().setBudget(salary)) return;
            w().setPayday(payday);
            refresh();
          }}
        >
          <header className="salary-head">
            <h1>قديش راتبك بالشهر؟</h1>
            <p>منه بنحسب قديش باقي معك.</p>
          </header>
          <PayPanel
            pay={parseFloat(salary) || 0}
            onPay={(to) => setSalary(String(to))}
            amount={
              <label className="add-amount">
                <input
                  inputMode="decimal"
                  dir="ltr"
                  placeholder="0"
                  aria-label="الراتب"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                />
                <span>JOD</span>
              </label>
            }
          />
          <label className="add-payday">
            <span>بينزل يوم</span>
            <select value={payday} onChange={(e) => setPayday(Number(e.target.value))}>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
            <span>بالشهر</span>
          </label>
          <div className="salary-actions">
            <button type="submit" className="in-go" disabled={!salary.trim()}>
              كمّل
            </button>
            <button type="button" className="in-quiet" onClick={() => setNoSalary(true)}>
              بعدين
            </button>
            <button
              type="button"
              className="in-link"
              onClick={() => window.dispatchEvent(new Event("flowance:video"))}
            >
              شوف كيف بتستخدمه
            </button>
          </div>
        </form>
      </div>
    );
  }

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
    setHeard("");
    (document.activeElement as HTMLElement | null)?.blur(); // the group question must not sit under the keyboard
  };

  const talk = async () => {
    if (mic === "idle") {
      // saying it again after a failed try replaces the words, it does not pile them up
      if (error && draft !== null) setDraft(null);
      setError("");
      setHeard("");
      const started = await w().captureRecordStart(setHeard, () => {
        setMic("idle");
        setError("الكتابة المباشرة مش شغالة على هالجهاز. اكبس كمان مرة وسجّل");
      });
      if (started) setMic("listening");
      return;
    }
    setError("");
    setMic("thinking");
    try {
      const said = await w().captureRecordStop(setHeard);
      setDraft((old) => (old ? old + " " + said : said));
      setHeard("");
    } catch (e) {
      setError((e as Error).message);
    }
    setMic("idle");
  };

  const confirmDraft = async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    setError("");
    setMic("thinking");
    try {
      add(await w().captureRecordParse(draft));
      setDraft(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setMic("idle");
  };

  // one tap files everything that was waiting for the same group (coffee and juice)
  const assign = (entry: Entry, choice: Choice) => {
    const group = w().setDailyGroup(entry.id, choice.key);
    setSaved((old) =>
      old.map((x) => {
        if (x.id === entry.id) return { ...x, group };
        if (x.bill || x.group || x.suggest !== "new:" + choice.name) return x;
        return { ...x, group: w().setDailyGroup(x.id, group) };
      }),
    );
  };

  const close = () => {
    if (mic === "listening") w().captureRecordCancel();
    setMic("idle");
    setText("");
    setDraft(null);
    setOpen(false);
    if (saved.length) w().toast("✓ انسجلوا", "var(--c-day-bd)");
    if (sum?.firstTime) window.dispatchEvent(new Event("flowance:tour"));
  };

  const choices: Choice[] = saved.some((e) => !e.bill) ? w().groupChoices() : [];

  return (
    <div
      className={"capture night" + (saved.length || draft !== null ? " has-saved" : "")}
      role="dialog"
      aria-label="تسجيل مصروف"
    >
      <Sky />
      <div className="capture-head">
        <span>
          {new Date().toLocaleDateString("ar-EG-u-nu-latn", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </span>
        <h1>شو صرفت اليوم؟</h1>
        {sum && (
          <p>
            صرفت اليوم <b>{money(sum.today)}</b>
            {sum.left !== null && (
              <>
                {" "}
                · باقي معك <b>{money(sum.left)}</b>
              </>
            )}
          </p>
        )}
      </div>

      <div className={"capture-stage " + mic}>
        <div className="orb-wrap">
          <span className="orb-glow" />
          <button
            type="button"
            className="orb"
            onClick={talk}
            disabled={mic === "thinking"}
            aria-label={mic === "listening" ? "إيقاف التسجيل" : "احكي مصروفك"}
          >
            <i />
            <i />
            <i />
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
        {heard && <p className="capture-heard">{heard}</p>}
        <p aria-live="polite">
          {mic === "idle" &&
            draft === null &&
            !error &&
            (saved.length ? (
              "اكبس الكرة إذا بدك تضيف كمان"
            ) : (
              <>
                اكبس واحكي شو صرفت
                <small>
                  مثلاً: «اشتريت قهوة بـ3 دنانير ونص، وحلقت بـ5 دنانير، واشتريت أواعي بـ35»
                </small>
              </>
            ))}
          {mic === "listening" && "بسمعك… اكبس لما تخلص"}
          {mic === "thinking" && "عم بفهم عليك…"}
        </p>
      </div>

      {draft !== null && mic !== "listening" && (
        <div className="capture-draft">
          <textarea
            onFocus={toTop}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.min(4, Math.max(2, Math.ceil(draft.length / 30)))}
            aria-label="اللي حكيته"
          />
          <div>
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={confirmDraft}
              disabled={mic === "thinking" || !draft.trim()}
            >
              {mic === "thinking" ? "عم بفهم عليك…" : "سجّل"}
            </button>
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => {
                setDraft(null);
                setError("");
              }}
              disabled={mic === "thinking"}
            >
              امسح
            </button>
          </div>
        </div>
      )}

      {error && <p className="capture-error">{error}</p>}

      {saved.length > 0 && (
        <ul className="capture-saved">
          {saved.map((entry) => (
            <li key={entry.id ?? entry.name + entry.amount}>
              <div>
                <span>
                  {entry.name} <b>{money(entry.amount)}</b>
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
              </div>
              {entry.bill ? (
                <small>انحسب من التزاماتك</small>
              ) : (
                <>
                  <small>
                    {entry.group ? "البند" + sectionLine(month, entry.group) : "بأي بند بدك إياه؟"}
                  </small>
                  <p className="capture-groups">
                    {choices.map((c) => (
                      <button
                        type="button"
                        key={c.key}
                        className={
                          entry.group === c.key
                            ? "on"
                            : !entry.group && entry.suggest === c.key
                              ? "hint"
                              : ""
                        }
                        style={{ "--c": c.color || "var(--brand)" } as CSSProperties}
                        aria-pressed={entry.group === c.key}
                        onClick={() => assign(entry, c)}
                      >
                        {c.name}
                      </button>
                    ))}
                    <button type="button" onClick={() => w().pickDailyGroup(entry.id)}>
                      ＋ غيرها
                    </button>
                  </p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {!saved.length && draft === null && !!sum?.due.length && (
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

      {draft === null && (
        <>
          <form className="capture-line" onSubmit={submit}>
            <input
              onFocus={toTop}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="أو اكتب: قهوة 2.5"
              aria-label="المصروف والمبلغ"
              enterKeyHint="done"
            />
            <button type="submit" onMouseDown={keepFocus} disabled={!text.trim()}>
              ضيف
            </button>
          </form>

          <button
            type="button"
            className={"capture-skip" + (saved.length ? " done" : "")}
            onClick={close}
          >
            {saved.length > 1 ? "سجّلهم" : saved.length ? "سجّله" : "ادخل التطبيق"}
          </button>
        </>
      )}
    </div>
  );
}
