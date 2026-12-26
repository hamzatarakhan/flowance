import { nudge } from "@/core/nudges";
import { useMonth } from "@/lib/month-store";

export function Nudge() {
  const state = useMonth();
  const message = state && nudge(state, state.daily ?? [], new Date());
  if (!message) return null;
  // keyed by its words, so a new message arrives instead of swapping in place
  return (
    <p key={message.text} className={"nudge " + message.tone} aria-live="polite">
      {message.text}
    </p>
  );
}
