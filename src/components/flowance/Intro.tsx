import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { isDemo, showSample } from "@/data/idb";
import { PayPanel, Sky, Sum, vars } from "./Sky";

const SEEN = "flowance_intro";

/** A small burst of dots, for the good moments. */
function Burst() {
  return (
    <span className="in-burst" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} style={vars({ "--turn": `${i * 30}deg`, "--hue": i % 3 })} />
      ))}
    </span>
  );
}

/* 1. The salary: drag it and watch it split. */
function Salary() {
  const [pay, setPay] = useState(800);
  return (
    <>
      <PayPanel
        pay={pay}
        onPay={setPay}
        amount={
          <div className="in-amount">
            <small>راتبك</small>
            <b>
              <Sum to={pay} /> <em>JOD</em>
            </b>
          </div>
        }
      />
    </>
  );
}

const SAID = [
  { words: ["قهوة", "دينارين"], name: "قهوة", sum: "2.000" },
  { words: ["بنزين", "عشرين"], name: "بنزين", sum: "20.000" },
  { words: ["غدا", "خمسة"], name: "غدا", sum: "5.000" },
];

/* 2. Speak: the ball listens, the words come, the expense lands. */
function Voice() {
  const [count, setCount] = useState(0); // how many have been "said"
  const [hearing, setHearing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const speak = () => {
    if (hearing) return;
    setHearing(true);
    timer.current = setTimeout(() => {
      setHearing(false);
      setCount((n) => n + 1);
    }, 1300);
  };
  useEffect(() => {
    const first = setTimeout(speak, 700); // shows itself once, then it is the person's turn
    return () => {
      clearTimeout(first);
      clearTimeout(timer.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = SAID[count % SAID.length]!;
  return (
    <>
      <button
        type="button"
        className={"in-orb" + (hearing ? " hearing" : "")}
        onClick={speak}
        aria-label="جرّب التسجيل"
      >
        <span className="in-ring" />
        <span className="in-ring" />
        <span className="in-ring" />
        <span className="orb">
          <i />
          <i />
          <i />
        </span>
      </button>
      <div className="in-heard">
        {hearing ? (
          <p key={count}>
            {next.words.map((word, i) => (
              <span style={vars({ "--n": i })} key={word}>
                {word}
              </span>
            ))}
          </p>
        ) : (
          <p className="in-wave" aria-hidden="true">
            {Array.from({ length: 13 }, (_, i) => (
              <i key={i} style={vars({ "--n": i })} />
            ))}
          </p>
        )}
      </div>
      <div className="in-stack">
        {Array.from({ length: Math.min(count, 2) }, (_, i) => {
          const at = count - 1 - i;
          const item = SAID[at % SAID.length]!;
          return (
            <div className="in-glass in-row in-land" key={at}>
              <i className="in-tick on" />
              <span>{item.name}</span>
              <b>{item.sum}</b>
            </div>
          );
        })}
      </div>
    </>
  );
}

const BILLS = [
  { name: "الإيجار", sum: 180 },
  { name: "الكهربا", sum: 35.5 },
  { name: "الإنترنت", sum: 20 },
];

/* 3. Bills: tick them off and watch what is owed fall. */
function Bills() {
  const [paid, setPaid] = useState([false, false, false]);
  const [burst, setBurst] = useState<number | null>(null);
  const owed = BILLS.reduce((sum, bill, i) => sum + (paid[i] ? 0 : bill.sum), 0);
  const tick = (i: number) => {
    if (!paid[i]) setBurst(i);
    setPaid((old) => old.map((v, n) => (n === i ? !v : v)));
  };
  useEffect(() => {
    const first = setTimeout(() => {
      setBurst(0);
      setPaid([true, false, false]);
    }, 900);
    return () => clearTimeout(first);
  }, []);

  return (
    <>
      <div className="in-total">
        <small>{owed ? "لسا عليك" : "خلصت كلها!"}</small>
        <b>
          <Sum to={owed} digits={3} /> <em>JOD</em>
        </b>
      </div>
      <div className="in-stack">
        {BILLS.map((bill, i) => (
          <button
            type="button"
            className={"in-glass in-row in-pop" + (paid[i] ? " done" : "")}
            style={vars({ "--n": i })}
            aria-pressed={paid[i]}
            onClick={() => tick(i)}
            key={bill.name}
          >
            <i className={paid[i] ? "in-tick on" : "in-tick"}>
              {burst === i && paid[i] && <Burst />}
            </i>
            <span>{bill.name}</span>
            <b>{bill.sum.toFixed(3)}</b>
          </button>
        ))}
      </div>
    </>
  );
}

const SHARES = [
  { name: "البيت", part: 42, color: "#5b8cff" },
  { name: "أكل", part: 27, color: "#2fe0b0" },
  { name: "مواصلات", part: 19, color: "#ffc14d" },
  { name: "ترفيه", part: 12, color: "#ff6fae" },
];

/* 4. Where it went: a ring that draws itself, and answers to a tap. */
function Where() {
  const [on, setOn] = useState(0);
  let before = 0;
  return (
    <>
      <div className="in-donut in-tilt">
        <svg viewBox="0 0 120 120">
          {SHARES.map((share, i) => {
            const start = before;
            before += share.part;
            return (
              <circle
                key={share.name}
                className={i === on ? "on" : ""}
                cx="60"
                cy="60"
                r="46"
                pathLength={100}
                stroke={share.color}
                strokeDasharray={`${share.part - 1.4} 100`}
                strokeDashoffset={-start}
                style={vars({ "--n": i })}
                onClick={() => setOn(i)}
              />
            );
          })}
        </svg>
        <span key={on}>
          <b>{SHARES[on]!.part}%</b>
          <small>{SHARES[on]!.name}</small>
        </span>
      </div>
      <div className="in-legend">
        {SHARES.map((share, i) => (
          <button
            type="button"
            className="in-glass in-pop"
            style={vars({ "--n": i, "--dot": share.color })}
            aria-pressed={i === on}
            onClick={() => setOn(i)}
            key={share.name}
          >
            {share.name}
          </button>
        ))}
      </div>
    </>
  );
}

const SLIDES: {
  title: string;
  text: string;
  colors: [string, string];
  Scene: () => ReactNode;
}[] = [
  {
    title: "اعرف قديش معك",
    text: "اكتب راتبك، وإحنا بنقسّمه وبنحسب الباقي. اسحب وجرّب.",
    colors: ["#3b6cff", "#22d3f5"],
    Scene: Salary,
  },
  {
    title: "احكيه، وبيتسجّل",
    text: "أو صوّر الفاتورة، أو الصق رسالة البنك. اكبس الكرة.",
    colors: ["#8b5cff", "#ff5fa2"],
    Scene: Voice,
  },
  {
    title: "دفعتها؟ علّم عليها",
    text: "فواتيرك بتضل قدامك لحد ما تدفعها. اكبس على الدايرة.",
    colors: ["#10d69b", "#2f7bff"],
    Scene: Bills,
  },
  {
    title: "وشوف وين راحت",
    text: "على شو صرفت، باليوم والشهر والسنة. اكبس على أي لون.",
    colors: ["#ffa62b", "#ff4f7b"],
    Scene: Where,
  },
];

/** The first open: what the app is for, in four pictures you can play with. */
export function Intro() {
  const [step, setStep] = useState<number | null>(null);
  const from = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // once per phone; ?intro and Settings show it again
    if (/[?&]intro\b/.test(location.search) || !localStorage.getItem(SEEN)) setStep(0);
    const replay = () => setStep(0);
    window.addEventListener("flowance:intro", replay);
    return () => window.removeEventListener("flowance:intro", replay);
  }, []);

  if (step === null) return null;
  const slide = SLIDES[step]!;
  const { Scene } = slide;
  const last = step === SLIDES.length - 1;
  const demo = isDemo();
  const go = (to: number) => setStep(Math.min(SLIDES.length - 1, Math.max(0, to)));
  const close = () => {
    localStorage.setItem(SEEN, "1");
    setStep(null);
    // the "what did you spend" screen (or the salary question) is waiting underneath
    window.dispatchEvent(new Event("flowance:capture"));
  };
  const start = (sample: boolean) => {
    localStorage.setItem(SEEN, "1");
    if (sample === demo) close();
    else showSample(sample); // reloads on the other set of data
  };
  /** The picture leans towards the finger. */
  const lean = (x: number, y: number) => {
    root.current?.style.setProperty("--px", String((x / innerWidth - 0.5) * 2));
    root.current?.style.setProperty("--py", String((y / innerHeight - 0.5) * 2));
  };

  return (
    <div
      ref={root}
      className="welcome intro night"
      role="dialog"
      aria-label="كيف بيشتغل التطبيق"
      style={vars({ "--a": slide.colors[0], "--b": slide.colors[1] })}
      onPointerDown={(e) => {
        // a drag on the salary slider is not a swipe
        from.current = (e.target as Element).closest("input") ? null : e.clientX;
        lean(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => lean(e.clientX, e.clientY)}
      onPointerUp={(e) => {
        lean(innerWidth / 2, innerHeight / 2);
        if (from.current === null) return;
        // right to left reading: a swipe towards the right goes forward
        const moved = e.clientX - from.current;
        if (Math.abs(moved) > 60) go(step + (moved > 0 ? 1 : -1));
      }}
    >
      <Sky />

      <div className="in-top">
        {/* kept in place on the first slide, so the bar never jumps */}
        <button
          type="button"
          className="in-back"
          aria-label="رجوع"
          style={step ? undefined : { visibility: "hidden" }}
          onClick={() => go(step - 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <span className="in-dots" aria-label={`${step + 1} من ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <button
              type="button"
              className={i < step ? "past" : i === step ? "now" : ""}
              onClick={() => go(i)}
              aria-label={`الشاشة ${i + 1}`}
              key={s.text}
            />
          ))}
        </span>
        <button type="button" className="in-skip" onClick={close}>
          تخطّي
        </button>
      </div>

      {/* a new slide is a new box, so its pictures play from the start */}
      <div className="in-slide" key={step}>
        <div className="in-scene">
          <Scene />
        </div>
        <h1>{slide.title}</h1>
        <p>{slide.text}</p>
      </div>

      <div className="in-actions">
        <button
          type="button"
          className="in-go"
          onClick={() => (last ? start(false) : go(step + 1))}
        >
          {last ? "يلا نبلّش" : "التالي"}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        {/* kept in place on every slide, so the main button never jumps */}
        <button
          type="button"
          className="in-quiet"
          style={last ? undefined : { visibility: "hidden" }}
          onClick={() => start(true)}
        >
          {demo ? "كمّل بالبيانات التجريبية" : "شوفه معبّى ببيانات تجريبية"}
        </button>
      </div>
    </div>
  );
}
