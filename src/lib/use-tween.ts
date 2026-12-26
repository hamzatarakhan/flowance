import { useEffect, useRef, useState } from "react";

import { countRoll } from "@/lib/sound";

/** Rolls a number to its new value, from zero the first time. */
export function useTween(target: number, ms = 700) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    // a hidden page gets no frames: show the number rather than leave it part way
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = target;
      setShown(target);
      return;
    }
    const a = from.current;
    const start = performance.now();
    if (Math.abs(target - a) >= 1) void countRoll(target > a);
    let id = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      from.current = a + (target - a) * (1 - (1 - t) ** 3);
      setShown(from.current);
      if (t < 1) id = requestAnimationFrame(step);
    });
    // never leave a sum part way: if frames stall, jump to the real number
    const settle = setTimeout(() => {
      cancelAnimationFrame(id);
      from.current = target;
      setShown(target);
    }, ms + 80);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(settle);
    };
  }, [target, ms]);
  return shown;
}
