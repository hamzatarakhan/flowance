import { type CSSProperties, type ReactNode } from "react";

import { useTween } from "@/lib/use-tween";

// Pieces shared by the screens that live under the night sky (styles/intro.css)

export const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** A number that rolls to its new value. */
export function Sum({ to, digits = 0 }: { to: number; digits?: number }) {
  return <bdi>{useTween(to, 700).toFixed(digits)}</bdi>;
}

export function Sky() {
  return <div className="in-sky" aria-hidden="true" />;
}

/** The 50 / 30 / 20 the app starts a salary with. */
export function Split({ pay }: { pay: number }) {
  return (
    <div className="in-split">
      <em>مثلاً، لو قسّمته هيك:</em>
      {(
        [
          ["أساسيات", 0.5],
          ["رفاهية", 0.3],
          ["ادخار", 0.2],
        ] as const
      ).map(([name, part], i) => (
        <span className="in-pop" style={vars({ "--n": i })} key={name}>
          <small>{name}</small>
          <b>
            <Sum to={pay * part} />
          </b>
        </span>
      ))}
    </div>
  );
}

export function PayRange({ pay, onPay }: { pay: number; onPay: (to: number) => void }) {
  const at = Math.min(3000, Math.max(300, pay));
  return (
    <input
      type="range"
      className="in-range"
      min={300}
      max={3000}
      step={50}
      value={at}
      onChange={(e) => onPay(+e.target.value)}
      aria-label="اسحب لتختار الراتب"
      style={vars({ "--at": `${((at - 300) / 2700) * 100}%` })}
    />
  );
}

/** One pane of glass for the salary: the amount, the slider, and how it splits. */
export function PayPanel({
  amount,
  pay,
  onPay,
}: {
  amount: ReactNode;
  pay: number;
  onPay: (to: number) => void;
}) {
  return (
    <div className="in-panel">
      {amount}
      <PayRange pay={pay} onPay={onPay} />
      <Split pay={pay} />
    </div>
  );
}
