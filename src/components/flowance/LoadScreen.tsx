import type { CSSProperties } from "react";

const SPENDS = ["قهوة 3.5", "حلاقة 5", "أواعي 35"];
const n = (i: number) => ({ "--n": i }) as CSSProperties;

// The splash: a few spends flow into the mark, the line climbs, the name arrives.
// CSS only, so it moves before any script loads. "night" gives it the sky of the screen that follows.
export function LoadScreen() {
  return (
    <div id="loadScreen" className="night">
      <div className="sp-stage">
        {SPENDS.map((s, i) => (
          <span className="sp-chip" key={s} style={n(i)} aria-hidden="true">
            {s}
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
    </div>
  );
}
