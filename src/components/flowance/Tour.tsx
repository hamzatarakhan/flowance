import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";

// The five things a new user has to know, in the order they do them.
// `action` steps let the user do the thing right there; the tour resumes when the sheet closes.
const STEPS: {
  target: string;
  title: string;
  text: string;
  action?: { label: string; run: () => void };
}[] = [
  {
    target: ".budget-amt-wrap",
    title: "حط راتبك",
    text: "اكبس هون واكتب قديش راتبك بالشهر. منه بنحسبلك قديش باقي معك.",
    action: { label: "حط راتبي", run: () => (window as any).editBudget() },
  },
  {
    target: ".quickadd-fab",
    title: "سجّل كل مصروف",
    text: "اشتريت إشي؟ اكبس ＋، اكتب المبلغ وعلى شو. وإذا لسا ما دفعته اختار «لسا عليّ».",
    action: {
      label: "جرّب هسه",
      run: () => document.querySelector<HTMLElement>(".quickadd-fab")?.click(),
    },
  },
  {
    target: ".quick-actions",
    title: "أو بدون كتابة",
    text: "احكي المصروف بصوتك، أو صوّر الفاتورة، أو الصق رسالة البنك، وإحنا بنعبّيه.",
  },
  {
    target: ".summary-card",
    title: "تابع مصاريك",
    text: "«باقي معك» بينقص لحاله مع كل مصروف، وتحته قديش صرفت اليوم وشو لسا عليك.",
  },
  {
    target: ".bottom-nav",
    title: "وين راح الراتب؟",
    text: "«مصاريفي» فيها كل اللي سجّلته، و«التحليل» و«الشهور» بيورّوك الصورة كاملة.",
  },
];

export function Tour() {
  const [step, setStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false); // the user is inside a sheet the step opened
  const [back, setBack] = useState(false); // going back stops the timer
  const [box, setBox] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    radius: string;
  } | null>(null);

  useEffect(() => {
    const start = () => {
      (window as any).setMode?.("monthly");
      document.querySelector(".scroll-body")?.scrollTo(0, 0);
      setBack(false);
      setBusy(false);
      setStep(0);
    };
    window.addEventListener("flowance:tour", start);
    return () => window.removeEventListener("flowance:tour", start);
  }, []);

  useLayoutEffect(() => {
    if (step === null) return;
    const measure = () => {
      const el = document.querySelector(STEPS[step]!.target);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const radius = getComputedStyle(el).borderRadius;
      setBox({
        top: r.top - 6,
        left: r.left - 6,
        width: r.width + 12,
        height: r.height + 12,
        radius: parseFloat(radius) ? `calc(${radius} + 6px)` : "22px",
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [step, busy]);

  if (step === null || busy || !box) return null;

  const s = STEPS[step]!;
  const last = step === STEPS.length - 1;
  const timed = step > 0 && !last && !s.action && !back;
  const below = box.top + box.height / 2 < window.innerHeight / 2;

  const finish = () => {
    setStep(null);
    (window as any).finishOnboarding();
  };
  const next = () => (last ? finish() : setStep(step + 1));
  const act = () => {
    if (!s.action) return next();
    setBusy(true);
    s.action.run();
    const wait = setInterval(() => {
      if (document.querySelector(".confirm-overlay")) return;
      clearInterval(wait);
      setBusy(false);
      next();
    }, 300);
  };

  return (
    <div className="tour" role="dialog" aria-label={s.title}>
      <button
        type="button"
        className="tour-hole"
        aria-label={s.title}
        onClick={act}
        style={{
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
          borderRadius: box.radius,
        }}
      />
      <div
        className="tour-card"
        style={
          below ? { top: box.top + box.height + 14 } : { bottom: window.innerHeight - box.top + 14 }
        }
      >
        <div className="tour-head">
          <span className="tour-num">{step + 1}</span>
          <h3>{s.title}</h3>
        </div>
        <p>{s.text}</p>
        <div className="tour-dots">
          {STEPS.map((_, i) => (
            <span key={i} className={i === step ? "on" : ""}>
              {i === step && (
                <i
                  className={timed ? "run" : ""}
                  style={
                    { "--dur": `${Math.max(6, s.text.split(" ").length / 2.5)}s` } as CSSProperties
                  }
                  onAnimationEnd={next}
                />
              )}
            </span>
          ))}
        </div>
        <div className="tour-btns">
          {s.action && (
            <button type="button" className="tour-main" onClick={act}>
              {s.action.label}
            </button>
          )}
          <button type="button" className={s.action ? "tour-alt" : "tour-main"} onClick={next}>
            {last ? "يلا نبلّش" : "التالي"}
          </button>
          {step > 0 && (
            <button
              type="button"
              className="tour-link"
              onClick={() => {
                setBack(true);
                setStep(step - 1);
              }}
            >
              رجوع
            </button>
          )}
          {!last && (
            <button type="button" className="tour-link" onClick={finish}>
              تخطي
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
