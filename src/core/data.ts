// What Flowance keeps, and the rules for loading, carrying over and backing it up.
// No DOM and no browser APIs: a React Native app supplies its own Store and reuses the rest.
import { DEFAULT_SECTIONS, type Bill, type Month, type Spend } from "./ledger.ts";

export type Saved = Month & { daily?: Spend[]; month_key?: string; onboarded?: boolean };
export type Snapshot = Saved & { key: string };

/** The only thing a platform has to provide. */
export interface Store {
  load(): Promise<Saved | null>;
  save(state: Saved): Promise<void>;
  /** Saved months, newest first. */
  months(): Promise<Snapshot[]>;
  month(key: string): Promise<Snapshot | null>;
  saveMonth(key: string, data: Saved): Promise<void>;
  deleteMonth(key: string): Promise<void>;
}

// ── loading and the month change ──

export const emptyState = (monthKey: string): Saved => ({
  budget: 0,
  salary: 0,
  onboarded: false,
  month_key: monthKey,
  cats_order: [],
  cats: { misc: [] },
  labels: {},
  daily: [],
  sections: [], // none until the user adds them
});

/** Data saved by any older version, with everything the app expects filled in. */
export function normalize(saved: Saved, thisMonth: string): Saved {
  const state: Saved & { id?: unknown } = { ...saved };
  delete state.id; // the storage's own row name
  state.salary ??= 0;
  state.labels ||= {};
  state.cats_order ||= [];
  state.cats ||= {};
  state.cats["misc"] ||= [];
  if (!Array.isArray(state.daily)) state.daily = [];
  state.month_key ||= thisMonth;
  // saved before sections could be removed: whoever has groups keeps the three they were seeing
  state.sections ??= state.cats_order.length ? DEFAULT_SECTIONS.map((s) => ({ ...s })) : [];
  for (const bills of Object.values(state.cats)) for (const bill of bills) bill.paid ??= false;
  return state;
}

export function nextMonthKey(key: string) {
  const [year = 0, month = 0] = key.split("-").map(Number);
  return `${month === 12 ? year + 1 : year}-${String(month === 12 ? 1 : month + 1).padStart(2, "0")}`;
}

/** The new month: same groups, only the repeating bills, all unpaid. Dated spends are history and stay. */
export function rollover(state: Saved, newKey: string, newId: () => string): Saved {
  const carry = (bills: Bill[] = []) =>
    bills.filter((b) => b.recurring).map((b) => ({ ...b, id: newId(), paid: false }));
  const cats_order = (state.cats_order ?? []).map((g) => ({ ...g }));
  const cats: Record<string, Bill[]> = { misc: carry(state.cats?.["misc"]) };
  for (const group of cats_order) cats[group.id] = carry(state.cats?.[group.id]);
  return {
    budget: state.budget ?? 0,
    salary: state.salary ?? 0,
    onboarded: true,
    month_key: newKey,
    cats_order,
    cats,
    ...(state.payday && { payday: state.payday }),
    ...(state.payDates && { payDates: state.payDates }),
    ...(state.sections && { sections: state.sections }),
    labels: { ...state.labels },
    daily: state.daily ?? [],
  };
}

// ── backup ──

export type Backup = {
  app: "flowance";
  version: 1;
  exportedAt: string;
  state: Saved;
  months: Snapshot[];
};

export function makeBackup(state: Saved, months: Snapshot[], when: Date): Backup {
  const copy: Saved & { id?: unknown } = { ...state };
  delete copy.id;
  return { app: "flowance", version: 1, exportedAt: when.toISOString(), state: copy, months };
}

const bad = () => new Error("not a Flowance backup");

type Raw = Record<string, unknown>;
const object = (v: unknown): Raw => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw bad();
  return v as Raw;
};
const list = (v: unknown): unknown[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw bad();
  return v;
};
// A file is someone else's input, and names and ids end up in the page's HTML.
const text = (v: unknown) =>
  String(v ?? "")
    .slice(0, 200)
    .replace(/</g, "‹")
    .replace(/>/g, "›")
    .replace(/"/g, "”")
    .replace(/'/g, "’");
const id = (v: unknown) => {
  const s = String(v ?? "");
  if (!/^[\w-]{1,64}$/.test(s) || s === "__proto__") throw bad();
  return s;
};
const num = (v: unknown) => Number(v) || 0;
const matching = (v: unknown, pattern: RegExp) => (pattern.test(String(v)) ? String(v) : "");
const MONTH = /^\d{4}-\d{2}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Rebuilds a saved month from known fields only. */
function cleanMonth(value: unknown): Saved {
  const m = object(value);
  const cats: Record<string, Bill[]> = {};
  for (const [key, bills] of Object.entries(object(m["cats"] ?? {}))) {
    cats[id(key)] = list(bills).map((value) => {
      const b = object(value);
      return {
        id: id(b["id"]),
        name: text(b["name"]),
        amount: num(b["amount"]),
        paid: !!b["paid"],
        recurring: !!b["recurring"],
      };
    });
  }
  const month: Saved = {
    budget: num(m["budget"]),
    salary: num(m["salary"]),
    onboarded: !!m["onboarded"],
    ...(m["payday"] ? { payday: Math.min(31, Math.max(1, Math.trunc(num(m["payday"])))) } : {}),
    ...(Array.isArray(m["payDates"]) && m["payDates"].length
      ? {
          payDates: [
            ...new Set(m["payDates"].map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))),
          ]
            .sort()
            .slice(-36),
        }
      : {}),
    cats,
    cats_order: list(m["cats_order"]).map((value) => {
      const g = object(value);
      const extra = g["budget"] === undefined ? {} : { budget: num(g["budget"]) };
      return {
        id: id(g["id"]),
        ...(g["section"] ? { section: id(g["section"]) } : {}),
        name: text(g["name"]),
        dec: num(g["dec"]) || 3,
        colorIdx: Math.abs(Math.trunc(num(g["colorIdx"]))),
        ...extra,
      };
    }),
    labels: Object.fromEntries(
      Object.entries(object(m["labels"] ?? {})).map(([key, name]) => [id(key), text(name)]),
    ),
    daily: list(m["daily"]).map((value) => {
      const s = object(value);
      const extra = s["group"] ? { group: id(s["group"]) } : {};
      return {
        id: id(s["id"]),
        name: text(s["name"]),
        amount: num(s["amount"]),
        date: matching(s["date"], DAY),
        ...extra,
      };
    }),
  };
  if (m["sections"] !== undefined) {
    month.sections = list(m["sections"]).map((value) => {
      const s = object(value);
      return {
        id: id(s["id"]),
        name: text(s["name"]),
        limit: s["limit"] === null || s["limit"] === undefined ? null : num(s["limit"]),
        ...(s["share"] === undefined ? {} : { share: num(s["share"]) }),
        ...(s["save"] ? { save: true } : {}),
      };
    });
  }
  const key = matching(m["month_key"], MONTH);
  return key ? { ...month, month_key: key } : month;
}

/** Throws on anything that is not a backup this app made. */
export function readBackup(json: string): Backup {
  let file: Raw;
  try {
    file = object(JSON.parse(json));
  } catch {
    throw bad();
  }
  if (file["app"] !== "flowance" || file["version"] !== 1) throw bad();
  const months = list(file["months"]).map((value) => {
    const key = matching(object(value)["key"], MONTH);
    if (!key) throw bad();
    return { ...cleanMonth(value), key };
  });
  return {
    app: "flowance",
    version: 1,
    exportedAt: matching(file["exportedAt"], /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/),
    state: cleanMonth(file["state"]),
    months,
  };
}

/** Erases everything: an empty current month and no saved ones. */
export async function wipe(store: Store, monthKey: string) {
  await store.save(emptyState(monthKey));
  for (const month of await store.months()) await store.deleteMonth(month.key);
}

/** Replaces everything. Old months are removed last, so a failure half way loses nothing. */
export async function restore(store: Store, backup: Backup) {
  for (const month of backup.months) await store.saveMonth(month.key, month);
  await store.save(backup.state);
  const keep = new Set(backup.months.map((m) => m.key));
  for (const old of await store.months()) if (!keep.has(old.key)) await store.deleteMonth(old.key);
}
