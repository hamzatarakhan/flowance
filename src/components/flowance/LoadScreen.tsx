import type { CSSProperties } from "react";

const ITEMS = [
  ["قهوة", "3.5"],
  ["حلاقة", "5"],
  ["أواعي", "35"],
] as const;
// what is left of 800 after each of them
const LEFT = ["800", "796.5", "791.5", "756.5"];
const n = (i: number) => ({ "--n": i }) as CSSProperties;
// one swell, twice over, so sliding it by half loops without a seam
const WAVE =
  "M0 40C65 10 130 10 195 40s130 30 195 0 130-30 195 0 130 30 195 0V200H0Z";

// The splash: a few spends flow into the mark, the line climbs, the name arrives.
// CSS only, so it moves before any script loads. "night" gives it the sky of the screen that follows.
// The looks, picked in the settings (html[data-splash]): "chips" above, "wave" (a calm tide),
// "receipt" (a bill prints), "count" (the salary ticks down) and "ask" (big type asks, then answers).
export function LoadScreen() {
  return (
    <div id="loadScreen" className="night">
      <div className="sp-stage">
        {ITEMS.map(([what, price], i) => (
          <span className="sp-chip" key={what} style={n(i)} aria-hidden="true">
            {what} {price}
          </span>
        ))}
        <div className="sp-tile">
          <svg className="sp-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <linearGradient id="sp-ink" gradientUnits="userSpaceOnUse" x1="8" y1="48" x2="56" y2="16">
              <stop style={{ stopColor: "var(--a)" }} />
              <stop offset="1" style={{ stopColor: "var(--b)" }} />
            </linearGradient>
            <path stroke="url(#sp-ink)" pathLength="1" d="M8 46 24 30l9 9 23-23" />
            <path stroke="url(#sp-ink)" pathLength="1" d="M41 16h15v15" />
          </svg>
        </div>
      </div>
      <span className="sp-name" dir="ltr" role="img" aria-label="Flowance">
        {[..."Flowance"].map((c, i) => (
          <i key={i} style={n(i)} aria-hidden="true">
            {c}
          </i>
        ))}
      </span>
      <span className="sp-tag">اعرف وين بيروح راتبك</span>
      <div className="sp-alt sp-receipt">
        <div className="sp-paper">
          <b dir="ltr">Flowance</b>
          {ITEMS.map(([what, price], i) => (
            <p key={what} style={n(i)}>
              <span>{what}</span>
              <span>{price}</span>
            </p>
          ))}
          <p className="sp-total" style={n(3)}>
            <span>باقي معك</span>
            <span>{LEFT[3]}</span>
          </p>
        </div>
        <span className="sp-line">اعرف وين بيروح راتبك</span>
      </div>
      <div className="sp-alt sp-count">
        <span className="sp-label">باقي معك</span>
        <div className="sp-roll" dir="ltr">
          <div>
            {LEFT.map((left) => (
              <b key={left}>{left}</b>
            ))}
          </div>
        </div>
        <ul>
          {ITEMS.map(([what, price], i) => (
            <li key={what} style={n(i)}>
              {what} <bdi dir="ltr">− {price}</bdi>
            </li>
          ))}
        </ul>
        <b className="sp-word" dir="ltr">
          Flowance
        </b>
      </div>
      <div className="sp-alt sp-ask">
        <div className="sp-q">
          {["وين", "راح", "راتبك؟"].map((word, i) => (
            <span key={word} style={n(i)}>
              <i>{word}</i>
            </span>
          ))}
        </div>
        <div className="sp-a">هسه بتعرف.</div>
        <b className="sp-word" dir="ltr">
          Flowance
        </b>
      </div>
      <div className="sp-waves" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 780 200" preserveAspectRatio="none">
            <path d={WAVE} />
          </svg>
        ))}
      </div>
    </div>
  );
}
