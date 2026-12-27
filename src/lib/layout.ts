import { useMemo, useSyncExternalStore } from "react";

import { arrange, type Layout } from "@/core/layout";

/** The pages that can be arranged, and their blocks in the order they come. */
export const PAGES = {
  home: {
    title: "الرئيسية",
    blocks: [
      ["salary", "كرت الراتب"],
      ["message", "رسالة التطبيق"],
      ["list", "الأقسام والبنود"],
      ["recent", "آخر المصاريف"],
    ],
    off: ["recent"],
  },
  report: {
    title: "وين راحت",
    blocks: [
      ["total", "ملخص الشهر"],
      ["trend", "شهر بشهر"],
      ["groups", "على شو انصرف"],
    ],
    off: [],
  },
  nav: {
    title: "الشريط اللي تحت",
    blocks: [
      ["home", "الرئيسية"],
      ["daily", "مصاريفي"],
      ["report", "وين راحت"],
      ["settings", "الإعدادات"],
      ["search", "بحث"],
    ],
    off: ["search"],
    locked: ["home", "settings"], // without these there is no way back
  },
} satisfies Record<
  string,
  { title: string; blocks: [string, string][]; off: string[]; locked?: string[] }
>;
export type PageId = keyof typeof PAGES;

const key = (page: PageId) => "flayout_" + page;
const listen = (changed: () => void) => {
  window.addEventListener("flowance:layout", changed);
  return () => window.removeEventListener("flowance:layout", changed);
};
const parse = (raw: string | null) => {
  try {
    return raw ? (JSON.parse(raw) as Partial<Layout>) : null;
  } catch {
    return null;
  }
};

/** The page's arrangement, kept on this phone. Saving null puts it back as it came. */
export function useLayout(page: PageId): [Layout, (next: Layout | null) => void] {
  const raw = useSyncExternalStore(
    listen,
    () => localStorage.getItem(key(page)),
    () => null,
  );
  const layout = useMemo(
    () =>
      arrange(
        parse(raw),
        PAGES[page].blocks.map(([id]) => id!),
        PAGES[page].off,
      ),
    [raw, page],
  );
  const save = (next: Layout | null) => {
    if (next) localStorage.setItem(key(page), JSON.stringify(next));
    else localStorage.removeItem(key(page));
    window.dispatchEvent(new Event("flowance:layout"));
  };
  return [layout, save];
}
