/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PayPanel, Sky } from "./Sky";
import { groupName, sectionOf, sectionsOf } from "@/core/ledger";
import { useMonth } from "@/lib/month-store";

type Entry = {
  id?: string;
  name: string;
  amount: number;
  bill: boolean;
  group?: string;
  undo: () => void;
};
/** A spend waiting for a yes: the بند and section chosen for it can still be changed. */
type Pick = { name: string; amount: number; bill: boolean; group?: string; section?: string };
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
// stable, so it runs once
const focusArea = (el: HTMLTextAreaElement | null) => el?.focus({ preventScroll: true });
// iOS scrolls the screen to where the field was before it moved to the top
const toTop = (e: React.FocusEvent) => e.currentTarget.closest(".capture")?.scrollTo(0, 0);

/** "أكل وشرب · قسم أساسيات" for the بند a spend was filed under. */
function groupLine(month: ReturnType<typeof useMonth>, key: string) {
  const group = month?.cats_order?.find((g) => g.id === key);
  if (!month || !group) return "بند";
  const name = groupName(group, month.labels);
  const sections = sectionsOf(month);
  const section = sections.find((s) => s.id === sectionOf(group, sections, name))?.name;
  return section ? `${name} · قسم ${section}` : name;
}

/** What it is doing while you wait, one line after another; the last one stays. */
function Waiting({ lines }: { lines: string[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((n) => Math.min(n + 1, lines.length - 1)), 1600);
    return () => clearInterval(timer);
  }, [lines.length]);
  return (
    <span className="waiting" key={at}>
      {lines[at]}
    </span>
  );
}

export function Capture() {
  const month = useMonth();
  const [open, setOpen] = useState(false);
  const [mic, setMic] = useState<"idle" | "listening" | "thinking">("idle");
  const [text, setText] = useState("");
  const [heard, setHeard] = useState("");
  // what was said, waiting to be checked
  const [draft, setDraft] = useState<string | null>(null);
  // opened to type or paste, not to speak
  const [write, setWrite] = useState(false);
  const [saved, setSaved] = useState<Entry[]>([]);
  const [review, setReview] = useState<Pick[]>([]);
  const [sorting, setSorting] = useState(false);
  const ahead = useRef<{ text: string; run: Promise<Pick[]> } | null>(null);
  const [error, setError] = useState("");
  const [sum, setSum] = useState<Summary | null>(null);
  const [salary, setSalary] = useState("");
  const [payday, setPayday] = useState(1);
  const [paidOn, setPaidOn] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [noSalary, setNoSalary] = useState(false);
  const refresh = () => setSum(w().captureSummary());

  useEffect(() => {
    const show = (e?: Event) => {
      const writing = (e as CustomEvent | undefined)?.detail === "write";
      setSaved([]);
      setHeard("");
      setWrite(writing);
      setDraft(writing ? "" : null);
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
            w().setPayday(payday, paidOn);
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
              <option value={0}>بيتغيّر كل شهر</option>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          {payday === 0 && (
            <label className="add-payday">
              <span>آخر راتب نزل</span>
              <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </label>
          )}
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

  const look = (found: Pick[]) => {
    setReview((old) => [...old, ...found]);
    setError("");
    (document.activeElement as HTMLElement | null)?.blur(); // the choices must not sit under the keyboard
    navigator.vibrate?.(12);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = w().parseExpenseLine(text);
    if (!items.length) return setError("اكتب المبلغ مع الاسم، مثلاً: قهوة 2.5");
    let found: Pick[] = items.map(w().captureGuess);
    setText("");
    setHeard("");
    (document.activeElement as HTMLElement | null)?.blur();
    if (found.some((x) => !x.bill && !x.group)) {
      setSorting(true);
      setMic("thinking");
      try {
        found = await w().captureRecordParse(text);
      } catch {
        // offline: the list still shows, and the user picks
      }
      setMic("idle");
    }
    look(found);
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
    setSorting(false);
    setMic("thinking");
    try {
      const said = await w().captureRecordStop(setHeard);
      const full = draft ? draft + " " + said : said;
      // the بنود are picked while you read your words, so «سجّل» has its answer ready
      const run: Promise<Pick[]> = w().captureRecordParse(full);
      run.catch(() => {});
      ahead.current = { text: full, run };
      setDraft(full);
      setHeard("");
    } catch (e) {
      setError((e as Error).message);
    }
    setMic("idle");
  };

  const confirmDraft = async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    setError("");
    setSorting(true);
    setMic("thinking");
    const held = ahead.current;
    ahead.current = null;
    try {
      look(await (held && held.text === draft ? held.run : w().captureRecordParse(draft)));
      setDraft(null);
    } catch (e) {
      // offline: read the lines here, and the user picks where they go
      const items = (draft ?? "").split("\n").flatMap((line) => w().parseExpenseLine(line));
      if (items.length) {
        look(items.map((item) => w().captureGuess(item)));
        setDraft(null);
      } else setError((e as Error).message);
    }
    setMic("idle");
  };

  const change = (at: number, next: Partial<Pick>) =>
    setReview((old) => old.map((x, i) => (i === at ? { ...x, ...next } : x)));

  const confirm = () => {
    add(w().captureSave(review));
    setReview([]);
  };

  const close = () => {
    if (mic === "listening") w().captureRecordCancel();
    setMic("idle");
    setText("");
    setDraft(null);
    setReview([]);
    setOpen(false);
    if (saved.length) w().toast("✓ انسجلوا", "var(--c-day-bd)");
    if (sum?.firstTime) window.dispatchEvent(new Event("flowance:tour"));
  };

  const sections = month ? sectionsOf(month) : [];
  const choices: Choice[] = review.some((x) => !x.bill) ? w().groupChoices() : [];
  const sectionFor = (key: string): string => w().captureSection(key);
  /** The بنود offered for one spend: those of its section, the chosen one first. */
  const offered = (item: Pick) => {
    const mine =
      item.group && !choices.some((c) => c.key === item.group)
        ? [{ key: item.group, name: item.group.replace(/^new:/, ""), color: "" }, ...choices]
        : choices;
    return mine
      .filter((c) => c.key === item.group || !sections.length || sectionFor(c.key) === item.section)
      .sort((a, b) => Number(b.key === item.group) - Number(a.key === item.group));
  };

  return (
    <div
      className={
        "capture night" +
        (saved.length || review.length || draft !== null ? " has-saved" : "") +
        (write && draft !== null ? " writing" : "")
      }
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
            (review.length ? (
              "لسا ما انحفظ. تأكد، وبعدين اكبس «سجّلهم»"
            ) : saved.length ? (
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
          {mic === "thinking" && (
            <Waiting
              key={sorting ? "sort" : "hear"}
              lines={
                sorting
                  ? [
                      month && sectionsOf(month).length ? "بشوف أقسامك وبنودك…" : "بشوف بنودك…",
                      "بحط كل مصروف بمكانه…",
                      "لحظة وبخلص…",
                    ]
                  : ["عم بسمع تسجيلك…", "بكتب اللي حكيته…", "لحظة وبخلص…"]
              }
            />
          )}
        </p>
      </div>

      {draft !== null && mic !== "listening" && (
        <div className="capture-draft">
          <textarea
            ref={write ? focusArea : undefined}
            onFocus={toTop}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.min(
              6,
              Math.max(write ? 4 : 2, draft.split("\n").length, Math.ceil(draft.length / 30)),
            )}
            placeholder={write ? "اكتب، أو الصق من النوتس.\nمثلاً: قهوة 2 وبنزين 10" : ""}
            aria-label={write ? "شو صرفت" : "اللي حكيته"}
          />
          <div>
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={confirmDraft}
              disabled={mic === "thinking" || !draft.trim()}
            >
              {mic === "thinking" ? "لحظة…" : "سجّل"}
            </button>
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => {
                if (write) return close();
                setDraft(null);
                setError("");
              }}
              disabled={mic === "thinking"}
            >
              {write ? "إلغاء" : "امسح"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="capture-error">{error}</p>}

      {(review.length > 0 || saved.length > 0) && (
        <ul className="capture-saved">
          {review.map((item, at) => (
            <li className="review" key={"r" + at}>
              <div>
                <span>
                  {item.name} <b>{money(item.amount)}</b>
                </span>
                <button
                  type="button"
                  onClick={() => setReview((old) => old.filter((_, i) => i !== at))}
                >
                  شيله
                </button>
              </div>
              {item.bill ? (
                <small>من التزاماتك، رح ينحسب مدفوع</small>
              ) : (
                <>
                  {sections.length > 0 && (
                    <>
                      <small>القسم</small>
                      <p className="capture-groups">
                        {sections.map((section) => (
                          <button
                            type="button"
                            key={section.id}
                            className={item.section === section.id ? "on" : ""}
                            aria-pressed={item.section === section.id}
                            onClick={() =>
                              change(at, {
                                section: section.id,
                                // a بند not made yet goes where it is told; an existing one stays in its own
                                group: item.group?.startsWith("new:")
                                  ? item.group
                                  : (choices.find(
                                      (c) =>
                                        !c.key.startsWith("new:") &&
                                        sectionFor(c.key) === section.id,
                                    )?.key ?? ""),
                              })
                            }
                          >
                            {section.name}
                          </button>
                        ))}
                      </p>
                    </>
                  )}
                  <small>{item.group ? "البند" : "اختار البند"}</small>
                  <p className="capture-groups">
                    {offered(item).map((c) => (
                      <button
                        type="button"
                        key={c.key}
                        className={item.group === c.key ? "on" : ""}
                        style={{ "--c": c.color || "var(--brand)" } as CSSProperties}
                        aria-pressed={item.group === c.key}
                        onClick={() => change(at, { group: c.key })}
                      >
                        {c.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        w()._qaPickGroup(
                          item.name,
                          item.group,
                          (key: string) => change(at, { group: key, section: sectionFor(key) }),
                          "إلغاء",
                          item.section,
                        )
                      }
                    >
                      ＋ غيره
                    </button>
                  </p>
                </>
              )}
            </li>
          ))}
          {saved.map((entry) => (
            <li key={entry.id ?? entry.name + entry.amount}>
              <div>
                <span>
                  ✓ {entry.name} <b>{money(entry.amount)}</b>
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
              <small>
                {entry.bill
                  ? "انحسب من التزاماتك"
                  : entry.group
                    ? "انسجل على " + groupLine(month, entry.group)
                    : "انسجل بدون بند"}
              </small>
            </li>
          ))}
        </ul>
      )}

      {!saved.length && !review.length && draft === null && !!sum?.due.length && (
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
              placeholder="أو اكتب شو صرفت هون"
              aria-label="المصروف والمبلغ"
              enterKeyHint="done"
            />
            <button type="submit" onMouseDown={keepFocus} disabled={!text.trim()}>
              ضيف
            </button>
          </form>
          <small className="capture-hint">مثلاً: اشتريت قهوة بـ2 وبيض بـ3 ونص</small>

          {review.length > 0 ? (
            <button type="button" className="capture-skip done" onClick={confirm}>
              {review.length > 1 ? "سجّلهم" : "سجّله"}
            </button>
          ) : (
            <button type="button" className="capture-skip" onClick={close}>
              ادخل التطبيق
            </button>
          )}
        </>
      )}
    </div>
  );
}
