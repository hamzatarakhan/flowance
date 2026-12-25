import { useSyncExternalStore } from "react";

import type { Month, Spend } from "@/core/ledger";

export type MonthState = Month & { month_key?: string; daily?: Spend[] };

// The old engine changes its state in place, so every publish wraps it in a new object to redraw.
let snapshot: { state: MonthState } | null = null;
const listeners = new Set<() => void>();

export function publish(state: MonthState) {
  snapshot = { state };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The current month, or null while the app is still loading. */
export function useMonth() {
  return useSyncExternalStore(subscribe, () => snapshot, () => null)?.state ?? null;
}
