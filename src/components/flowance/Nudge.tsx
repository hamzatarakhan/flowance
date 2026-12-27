import { useState } from "react";

import { nudge } from "@/core/nudges";
import { useMonth } from "@/lib/month-store";

const CLOSED = "fnudge";

export function Nudge() {
  const state = useMonth();
  const [closed, setClosed] = useState(() =>
    typeof window === "undefined" ? null : localStorage.getItem(CLOSED),
  );
  const message = state && nudge(state, state.daily ?? [], new Date());
  if (!message) return null;
  // closing lasts the day; a message of another kind (a warning after good news) still shows
  const today = new Date().toDateString() + message.tone;
  if (closed === today) return null;
  const close = () => {
    localStorage.setItem(CLOSED, today);
    setClosed(today);
  };
  // keyed by its words, so a new message arrives instead of swapping in place
  return (
    <p key={message.text} className={"nudge " + message.tone} aria-live="polite">
      <span>{message.text}</span>
      <button type="button" onClick={close} aria-label="سكّر الرسالة">
        ✕
      </button>
    </p>
  );
}
