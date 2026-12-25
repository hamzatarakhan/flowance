import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

// What a new user has to know, in the order they do it. Update this list whenever the app gains a feature.
// `target` is a selector list: the first match of each is lit together.
// `action` steps let the user do the thing right there; the tour resumes when the sheet closes.
const STEPS: {
  target: string;
  title: string;
  text: string;
  action?: { label: string; run: () => void };
  demo?: "swipe"; // the card draws the gesture, so it shows even before there is anything to swipe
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
    text: "اشتريت إشي؟ اكبس ＋، اكتب المبلغ وعلى شو. مش اليوم؟ اختار «امبارح» أو يوم تاني. ولسا ما دفعته؟ «لسا عليّ».",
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
    target: ".sec-head, .group-tabs-bar, #listViewArea .lv-item",
    title: "مجموعاتك",
    text: "هون مجموعاتك، اكبس على المجموعة بتفتح بنودها، والـ ＋ تبعها بيسجّل فيها. ولما تدفع التزام اكبس دائرته.",
  },
  {
    target: ".gtab-empty-btn, .lv-add-cat-btn",
    title: "ضيف مجموعة",
    text: "اكبس «إضافة مجموعة» تحت «مجموعاتي»، واكتب اسمها أو اختار من الاقتراحات.",
    action: { label: "ضيف هسه", run: () => (window as any).addCategory() },
  },
  {
    target: "#listViewArea .lv-cat, .gtab-empty",
    title: "احذف بالسحب",
    text: "اسحب المجموعة أو أي سطر على الجنب بيطلع «حذف». المجموعات والبنود بنسألك قبل، والمصروف اليومي بترجّعه بـ«تراجع».",
    demo: "swipe",
  },
  {
    target: ".bottom-nav",
    title: "وين راحت مصاريك؟",
    text: "«وين راحت» بتورجيك على شو صرفت. وكل ما تفتح التطبيق بيسألك «شو صرفت؟»، احكي، صلّح النص إذا بدك، وبيسألك بأي مجموعة. زر «؟» بيعيد الجولة.",
  },
];

const GAP = 16;
type Step = (typeof STEPS)[number];
type Box = {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: string;
  cardTop: number;
  caret: number;
  side: "under" | "over" | "none";
};

const parts = (step: Step) =>
  step.target
    .split(", ")
    .map((sel) => document.querySelector<HTMLElement>(sel))
    .filter((el): el is HTMLElement => !!el && el.getBoundingClientRect().height > 0);

function around(els: HTMLElement[]) {
  const rects = els.map((el) => el.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top)) - 6;
  const left = Math.min(...rects.map((r) => r.left)) - 6;
  const right = Math.max(...rects.map((r) => r.right)) + 6;
  const bottom = Math.max(...rects.map((r) => r.bottom)) + 6;
  return { top, left, right, bottom };
}

export function Tour() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [step, setStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false); // the user is inside a sheet the step opened
  const [back, setBack] = useState(false); // going back stops the timer
  const [box, setBox] = useState<Box | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const start = () => {
      (window as any).setMode?.("monthly");
      document.querySelector(".scroll-body")?.scrollTo({ top: 0, behavior: "instant" });
      setSteps(STEPS.filter((s) => parts(s).length)); // drop what isn't on screen, so the count stays true
      setBox(null);
      setBack(false);
      setBusy(false);
      setStep(0);
    };
    window.addEventListener("flowance:tour", start);
    return () => window.removeEventListener("flowance:tour", start);
  }, []);

  // Measured every frame: fonts, data, rotation and the phone's toolbars all move things after the first look.
  useLayoutEffect(() => {
    if (step === null || busy) return;
    let frame = 0;
    let seen = "";
    const measure = () => {
      frame = requestAnimationFrame(measure);
      const s = steps[step];
      const els = s ? parts(s) : [];
      const tour = root.current;
      if (!els.length || !tour) return;
      const screen = tour.clientHeight;
      const style = getComputedStyle(tour);
      const top = parseFloat(style.paddingTop) + GAP; // notch
      const bottom = screen - parseFloat(style.paddingBottom) - GAP; // home bar
      const height = card.current?.offsetHeight ?? 230;
      let r = around(els);
      // the card sits right against what it explains: under it, else over it
      const under = () => r.top >= 0 && r.bottom + GAP + height <= bottom;
      const over = () => r.bottom <= screen && r.top - GAP - height >= top;
      const body = document.querySelector(".scroll-body");
      if (!under() && !over() && body?.contains(els[0]!)) {
        body.scrollBy({ top: r.top - top, behavior: "instant" });
        r = around(els);
      }
      const side = under() ? "under" : over() ? "over" : "none";
      const cardTop =
        side === "under"
          ? r.bottom + GAP
          : side === "over"
            ? r.top - GAP - height
            : bottom - height;
      // neither fits (a phone on its side): card at the bottom, light only what shows above it
      const from = Math.max(r.top, 0);
      const to = side === "none" ? Math.min(r.bottom, cardTop - GAP) : r.bottom;
      const radius = els.length === 1 ? parseFloat(getComputedStyle(els[0]!).borderRadius) : 0;
      const cardLeft = card.current?.offsetLeft ?? 16;
      const cardWidth = card.current?.offsetWidth ?? 340;
      const next: Box = {
        top: from,
        left: r.left,
        width: r.right - r.left,
        height: to - from,
        radius: radius ? `${radius + 6}px` : "22px",
        cardTop,
        caret: Math.min(Math.max((r.left + r.right) / 2 - cardLeft, 30), cardWidth - 30),
        side,
      };
      const key = JSON.stringify(next);
      if (key === seen) return;
      seen = key;
      setBox(next);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [step, busy, steps]);

  if (step === null || busy) return null;

  const s = steps[step]!;
  const last = step === steps.length - 1;
  const timed = step > 0 && !last && !s.action && !back;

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
    <div className="tour" role="dialog" aria-label={s.title} ref={root}>
      <button
        type="button"
        className="tour-hole"
        aria-label={s.title}
        onClick={act}
        style={
          box
            ? {
                top: box.top,
                left: box.left,
                width: box.width,
                height: box.height,
                borderRadius: box.radius,
              }
            : { top: "50%", left: "50%", width: 0, height: 0 }
        }
      />
      <div
        ref={card}
        className={"tour-card " + (box?.side ?? "none")}
        style={
          box
            ? ({ top: box.cardTop, "--caret": `${box.caret}px` } as CSSProperties)
            : { top: "40%", visibility: "hidden" }
        }
      >
        <div className="tour-body" key={step}>
          <div className="tour-head">
            <span className="tour-num">{step + 1}</span>
            <h3>{s.title}</h3>
          </div>
          <p>{s.text}</p>
          {s.demo && (
            <div className="tour-demo" aria-hidden="true">
              <b>حذف</b>
              <span>
                أكل وشرب
                <i />
              </span>
            </div>
          )}
          <div className="tour-dots">
            {steps.map((_, i) => (
              <span key={i} className={i === step ? "on" : ""}>
                {i === step && (
                  <i
                    className={timed ? "run" : ""}
                    style={
                      {
                        "--dur": `${Math.max(6, s.text.split(" ").length / 2.5)}s`,
                      } as CSSProperties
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
    </div>
  );
}
