// Flowance's money rules, with no screen and no storage, so a React Native app can use this file as it is.
// Do not import anything from the DOM, React or the browser here.

export type Bill = {
  id: string;
  name: string;
  amount: number;
  paid?: boolean;
  recurring?: boolean;
};
export type Group = { id: string; name: string; colorIdx?: number; section?: string };
/** A part of the salary. `limit` null means "its share of the salary"; `save` money is kept aside. */
/** `limit` is a fixed monthly amount; without it the section takes `share` percent of the salary. */
export type Section = {
  id: string;
  name: string;
  limit: number | null;
  share?: number | undefined;
  save?: boolean;
};
export type Spend = { id: string; name: string; amount: number; date: string; group?: string };
export type Month = {
  budget?: number;
  /** The day of the month the salary arrives; 1 (or none) is the calendar month. */
  payday?: number;
  /** the dates the salary actually landed, for one that moves from month to month */
  payDates?: string[];
  salary?: number;
  cats?: Record<string, Bill[]>;
  cats_order?: Group[];
  labels?: Record<string, string>;
  sections?: Section[];
};
export type ReportItem = { id: string; name: string; amount: number; bill: boolean; date: string };
export type ReportGroup = {
  id: string;
  name: string;
  colorIdx: number | null;
  total: number;
  items: ReportItem[];
};

// ── numbers and dates ──

/** Arabic and Persian digits, and the Arabic decimal key, as plain ones. */
export function toWestern(value: unknown): string {
  return String(value)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".");
}

const pad = (n: number) => String(n).padStart(2, "0");
/** Local calendar day, never UTC. */
export const dayKey = (d: Date) => `${monthKey(d)}-${pad(d.getDate())}`;
export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const parseDay = (key: string) => {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// ── the salary month: from one salary day to the next ──

/** A fixed day of the month, or the dates the salary landed when it moves around. */
export type Pay = number | string[];

export const payDay = (
  month?: { payday?: number | undefined; payDates?: string[] | undefined } | null,
): Pay =>
  month?.payDates?.length
    ? month.payDates
    : Math.min(31, Math.max(1, Math.trunc(Number(month?.payday) || 1)));

/** Whether salary months part ways with calendar months. */
const offCalendar = (payday: Pay) => Array.isArray(payday) || payday > 1;

const shiftKey = (key: string, by: number) => {
  const [y = 0, m = 1] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
};

/** The month each landed salary pays for: the late-in-the-month rule, and never the same one twice. */
function landed(dates: string[]) {
  let last = "";
  return dates.map((from) => {
    const day = parseDay(from);
    let key = monthKey(
      new Date(day.getFullYear(), day.getMonth() + (day.getDate() > 15 ? 1 : 0), 1),
    );
    if (key <= last) key = shiftKey(last, 1);
    last = key;
    return { from, key };
  });
}

const eve = (day: Date) => dayKey(new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1));

/**
 * The salary month a day belongs to. A salary late in the month (after the 15th) pays for the month
 * after it, so from that day on the days count there; an early one keeps its own month until the next.
 * A salary with no fixed day starts its month only when it is recorded as landed.
 */
export function cycleKey(day: Date, payday: Pay = 1): string {
  if (Array.isArray(payday)) {
    const all = landed(payday);
    const at = dayKey(day);
    const current = all.filter((s) => s.from <= at).at(-1);
    if (current) return current.key;
    // before the first one on record: as if it had always come on that day
    const guess = cycleKey(day, Number(all[0]!.from.slice(8)));
    const before = shiftKey(all[0]!.key, -1);
    return guess < before ? guess : before;
  }
  const last = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
  const started = day.getDate() >= Math.min(payday, last);
  const shift = (payday > 15 ? 1 : 0) - (started ? 0 : 1);
  return monthKey(new Date(day.getFullYear(), day.getMonth() + shift, 1));
}

/** First and last day of a salary month. A salary day past a short month's end arrives on its last day. */
export function cycleRange(key: string, payday: Pay = 1): [string, string] {
  if (Array.isArray(payday)) {
    const all = landed(payday);
    const at = all.findIndex((s) => s.key === key);
    if (at >= 0) {
      const from = parseDay(all[at]!.from);
      // the last one runs until the next salary lands: a month is the expectation
      const next = all[at + 1]
        ? parseDay(all[at + 1]!.from)
        : new Date(from.getFullYear(), from.getMonth() + 1, from.getDate());
      return [all[at]!.from, eve(next)];
    }
    const [from, to] = cycleRange(key, Number(all[0]!.from.slice(8)));
    const limit = eve(parseDay(all[0]!.from));
    return [from, key < all[0]!.key && to > limit ? limit : to];
  }
  const [y = 0, m = 1] = key.split("-").map(Number);
  const start = (month: number) =>
    new Date(y, month, Math.min(payday, new Date(y, month + 1, 0).getDate()));
  const first = payday > 15 ? m - 2 : m - 1;
  return [dayKey(start(first)), eve(start(first + 1))];
}

/** Where today sits in its salary month. */
export function cycleOf(now: Date, payday: Pay = 1) {
  const key = cycleKey(now, payday);
  const [from, end] = cycleRange(key, payday);
  // a salary that is late stretches its month to today
  const to = Array.isArray(payday) && dayKey(now) > end ? dayKey(now) : end;
  const apart = (a: Date, b: Date) => Math.round((+b - +a) / 864e5);
  const days = apart(parseDay(from), parseDay(to)) + 1;
  const day = apart(parseDay(from), parseDay(dayKey(now))) + 1;
  return { key, from, to, day, days, daysLeft: Math.max(1, days - day + 1) };
}

/** Whether a dated thing belongs to a month ("2026-12", by salary day) or a day ("2026-12-05"). */
export const inMonth = (date: string | undefined, key: string, payday: Pay = 1) =>
  key.length === 7 && offCalendar(payday) && String(date).length === 10
    ? cycleKey(parseDay(String(date)), payday) === key
    : String(date || "").startsWith(key);

/** The salary month a saved date falls in. */
export const keyOfDate = (date: string, payday: Pay = 1) =>
  offCalendar(payday) && date.length === 10 ? cycleKey(parseDay(date), payday) : date.slice(0, 7);

// ── totals ──

type Priced = { amount?: number | string };
export const sum = (items: Priced[] = []) => items.reduce((a, r) => a + (Number(r.amount) || 0), 0);

/** The listed groups' bills: everything, what is paid, and how many of each. */
export function billTotals(month: Month) {
  const bills = (month.cats_order ?? []).flatMap((g) => month.cats?.[g.id] ?? []);
  const paid = bills.filter((b) => b.paid);
  return { total: sum(bills), paid: sum(paid), count: bills.length, paidCount: paid.length };
}

/** Daily spends whose date starts with `prefix`: a day or a month key. */
export const spentIn = (spends: Spend[], key: string, payday: Pay = 1) =>
  sum(spends.filter((s) => inMonth(s.date, key, payday)));

// ── sections: needs, wants, saving (the 50/30/20 starting point), and any the user adds ──

export const DEFAULT_SECTIONS: Section[] = [
  { id: "needs", name: "أساسيات", limit: null },
  { id: "wants", name: "رفاهية", limit: null },
  { id: "save", name: "ادخار", limit: null, save: true },
];
const SHARES: Record<string, number> = { needs: 0.5, wants: 0.3, save: 0.2 };

/** The usual percentage of the salary for one of the three; 0 for a section the user made up. */
export const shareOf = (id: string) => (SHARES[id] ?? 0) * 100;

export const sectionsOf = (month: Month) => month.sections ?? DEFAULT_SECTIONS;

/** The section a group sits in: the one it was put in, else what its name says. "" if there is none. */
export function sectionOf(group: Group, sections: Section[], name = group.name) {
  const has = (id?: string) => sections.some((s) => s.id === id);
  if (has(group.section)) return group.section!;
  const guess = /ادخار|توفير|جمعي|استثمار/.test(name)
    ? "save"
    : /ترفيه|مطعم|مطاعم|قهو|تسوق|سينما|سفر|رحل/.test(name)
      ? "wants"
      : "needs";
  return has(guess) ? guess : has("needs") ? "needs" : "";
}

/** Each section's amount for the month, and what its groups take of it: every bill, plus the spends. */
export function sectionSummary(month: Month, spends: Spend[], key: string) {
  const sections = sectionsOf(month);
  const budget = Number(month.budget) || 0;
  const mine = spends.filter((s) => inMonth(s.date, key, payDay(month)));
  return sections.map((section) => {
    const groups = (month.cats_order ?? []).filter(
      (g) => sectionOf(g, sections, groupName(g, month.labels)) === section.id,
    );
    const used = groups.reduce(
      (a, g) => a + sum(month.cats?.[g.id]) + sum(mine.filter((s) => s.group === g.id)),
      0,
    );
    const amount = section.limit ?? (budget * (section.share ?? shareOf(section.id))) / 100;
    // what is set aside but not paid yet: part of `used`, not yet spent
    const owed = groups.reduce((a, g) => a + sum(month.cats?.[g.id]?.filter((b) => !b.paid)), 0);
    return { ...section, groupIds: groups.map((g) => g.id), used, owed, amount };
  });
}

/**
 * Saving not yet put aside, so not money to spend. Only once the user has asked to save (set an amount,
 * or made a group for it), and never more than what is left: unmet saving is not overspending.
 */
export function savingsToKeep(month: Month, spends: Spend[], key: string) {
  const wanted = sectionSummary(month, spends, key).reduce(
    (a, s) =>
      a +
      (s.save && (s.limit !== null || s.share !== undefined || s.groupIds.length)
        ? Math.max(0, s.amount - s.used)
        : 0),
    0,
  );
  const free =
    (Number(month.budget) || 0) - billTotals(month).total - spentIn(spends, key, payDay(month));
  return Math.max(0, Math.min(wanted, free));
}

/** Salary, minus every bill (paid or owed), what was spent and the saving still to do. Null with no salary. */
export function leftThisMonth(month: Month, spends: Spend[], key: string): number | null {
  const budget = Number(month.budget) || 0;
  if (budget <= 0) return null;
  return (
    budget -
    billTotals(month).total -
    spentIn(spends, key, payDay(month)) -
    savingsToKeep(month, spends, key)
  );
}

/** What can be spent per day, today included, until the month ends. */
export function dailyAllowance(left: number, today: Date, payday: Pay = 1) {
  const { daysLeft } = cycleOf(today, payday);
  return { daysLeft, perDay: left / daysLeft };
}

/** The salary's share of one day: what the bills and the saving leave, spread over the month. Null with no salary. */
export function dailyLimit(month: Month, key: string): number | null {
  const budget = Number(month.budget) || 0;
  if (budget <= 0) return null;
  const free = budget - billTotals(month).total - savingsToKeep(month, [], key);
  const [from, to] = cycleRange(key, payDay(month));
  return Math.max(0, free) / (Math.round((+parseDay(to) - +parseDay(from)) / 864e5) + 1);
}

/** A month as the yearly view counts it. `spent` is that month's daily total. */
export function yearTotals(month: Month, spent: number) {
  const listed = billTotals(month);
  const misc = month.cats?.["misc"] ?? [];
  const total = listed.total + sum(misc) + spent;
  const paid = listed.paid + sum(misc.filter((b) => b.paid)) + spent;
  const salary = Number(month.salary) || 0;
  const budget = Number(month.budget) || 0;
  return { total, paid, salary, budget, saved: salary > 0 ? salary - total : null };
}

/**
 * Where one month's money went, by group. `now` supplies the groups and names that exist today,
 * for spends filed under a group the saved month did not have.
 */
export function monthBreakdown(month: Month, now: Month, spends: Spend[], key: string) {
  const known = [...(month.cats_order ?? []), ...(now.cats_order ?? [])];
  const groups = new Map<string, ReportGroup>();
  let bills = 0;
  let daily = 0;
  let due = 0;

  const add = (groupId: string | undefined, item: ReportItem) => {
    const group = known.find((g) => g.id === groupId);
    const id = group?.id ?? "";
    let entry = groups.get(id);
    if (!entry) {
      entry = {
        id,
        name: group ? groupName(group, month.labels, now.labels) : "بدون بند",
        colorIdx: group ? (group.colorIdx ?? 0) : null,
        total: 0,
        items: [],
      };
      groups.set(id, entry);
    }
    entry.total += item.amount;
    entry.items.push(item);
  };

  for (const group of month.cats_order ?? []) {
    for (const bill of month.cats?.[group.id] ?? []) {
      const amount = Number(bill.amount) || 0;
      if (!amount) continue;
      if (!bill.paid) {
        due += amount;
        continue;
      }
      bills += amount;
      add(group.id, { id: bill.id, name: bill.name, amount, bill: true, date: "" });
    }
  }
  for (const spend of spends) {
    if (!inMonth(spend.date, key, payDay(now))) continue;
    const amount = Number(spend.amount) || 0;
    daily += amount;
    add(spend.group, {
      id: spend.id,
      name: spend.name || "مصروف",
      amount,
      bill: false,
      date: spend.date,
    });
  }
  return {
    budget: Number(month.budget) || 0,
    keep: savingsToKeep(
      {
        ...month,
        ...(now.payday && { payday: now.payday }),
        ...(now.payDates && { payDates: now.payDates }),
        ...(now.sections && { sections: now.sections }),
      },
      spends,
      key,
    ),
    bills,
    daily,
    due,
    total: bills + daily,
    groups: [...groups.values()].sort((a, b) => b.total - a.total),
  };
}

// ── understanding what was typed or said ──

/** "قهوة 2.5 وبنزين 20" or "2.5 قهوة" → [{ name, amount }] */
export function parseExpenseLine(line: unknown) {
  // "3 ونص" and "3 دنانير وربع" are one number
  // ponytail: only a half and a quarter; "إلا ربع" and spelled-out numbers go to the AI when said aloud
  const text = toWestern(line)
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(
      /(\d+)(?:\s*(?:دنانير|دينار|ليرات|ليرة|JOD|JD))?\s*و\s*(نصف|نص|ربع)(?=\s|[،,.]|$)/gi,
      (_, whole, part) => String(+whole + (part === "ربع" ? 0.25 : 0.5)),
    );
  const numbers = text.match(/\d+(?:\.\d+)?/g) ?? [];
  const words = text.split(/\d+(?:\.\d+)?/).map((part) =>
    part
      .replace(/[،,+]/g, " ")
      .replace(/(^|\s)(دنانير|دينار|ليرات|ليرة|JOD|JD)(?=\s|$)/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^(صرفت|دفعت|اشتريت)(\s+|$)/, "")
      .replace(/^(على|ع)\s+/, "")
      .replace(/\s+(ب|بـ)$/, "")
      .trim(),
  );
  const nameFirst = !!words[0];
  return numbers
    .map((number, i) => {
      let name = (words[nameFirst ? i : i + 1] ?? "").replace(/^و\s+/, "");
      // ponytail: the attached "and" (وقهوة). A short exception list; widen it if a name loses its first letter.
      if (i > 0) name = name.replace(/^و(?!قود|رق|رد)(?=\S{3})/, "");
      return { name: name || "مصروف", amount: parseFloat(number) };
    })
    .filter((item) => item.amount > 0);
}

/** Two spellings of the same name compare equal. */
export const nameKey = (value: unknown) =>
  String(value || "")
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/^ال/, "");

export const STARTER_GROUPS: [string, RegExp][] = [
  ["أكل وشرب", /قهو|شاي|عصير|اكل|أكل|غدا|فطور|عشا|مطعم|شاورما|ساندويش|برجر|بيتزا|كنافه|كنافة/],
  ["مواصلات", /بنزين|وقود|تكسي|باص|مواصلات|كريم|اوبر|أوبر/],
  ["البيت", /خضار|خضرا|خبز|سوبر|بقال|مونة|لحم|دجاج|جاج/],
];

/** A month's own name for a group wins over today's name, then the group's first name. */
export function groupName(
  group: Group,
  monthLabels?: Record<string, string>,
  nowLabels?: Record<string, string>,
) {
  return monthLabels?.[group.id] || nowLabels?.[group.id] || group.name;
}

/** A group whose bills or label look like this name. */
export function similarGroup(name: string, now: Month): string | null {
  const wanted = name.toLowerCase();
  const groups = now.cats_order ?? [];
  for (const group of groups) {
    for (const bill of now.cats?.[group.id] ?? []) {
      const other = String(bill.name || "").toLowerCase();
      if (other.length > 1 && (wanted.includes(other) || other.includes(wanted))) return group.id;
    }
  }
  for (const group of groups) {
    const label = groupName(group, undefined, now.labels).toLowerCase();
    if (wanted.split(" ").some((word) => word.length > 2 && label.includes(word))) return group.id;
  }
  return null;
}

/**
 * The group to offer for a spend: last time's choice for this name, then what the word means,
 * then a bill with a like name. "new:name" means a starter group that does not exist yet.
 */
export function suggestGroup(name: string, now: Month, spends: Spend[]): string | null {
  const groups = now.cats_order ?? [];
  const key = nameKey(name);
  const last = [...spends]
    .reverse()
    .find((s) => nameKey(s.name) === key && groups.some((g) => g.id === s.group));
  if (last?.group) return last.group;
  const starter = STARTER_GROUPS.find(([, words]) => words.test(name))?.[0];
  if (starter) {
    return (
      groups.find((g) => groupName(g, undefined, now.labels) === starter)?.id ?? "new:" + starter
    );
  }
  return similarGroup(name, now);
}

/** What is left in a month's report. Owed bills only count while the month is still running. */
export const reportLeft = (
  r: { budget: number; total: number; due: number; keep?: number },
  running: boolean,
) => r.budget - r.total - (running ? r.due + (r.keep ?? 0) : 0);

// ── labels ──

export const MONTHS_AR = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
const DAYS_AR = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** "2026-12" → "ديسمبر 2026" */
export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS_AR[(m ?? 1) - 1]} ${y}`;
}

/** A salary month's name: the month itself, or its dates when the salary day is not the 1st. */
export function salaryLabel(key: string, payday: Pay = 1) {
  if (!offCalendar(payday)) return monthLabel(key);
  const short = (day: string) => dayLabel(day).replace(/^\S+ /, "");
  const [from, to] = cycleRange(key, payday);
  // the month that is running has no end yet
  if (Array.isArray(payday) && landed(payday).at(-1)?.key === key) return `من ${short(from)}`;
  return `${short(from)} – ${short(to)}`;
}

/** "2026-12-25" → "الجمعة 25 ديسمبر" */
export function dayLabel(key: string) {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  return `${DAYS_AR[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS_AR[m - 1]}`;
}

export const money = (n: number, decimals = 3) =>
  (Number(n) || 0).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

// ── the home screen ──

/** Everything the home screen shows, from one month and its daily spends. */
export function homeSummary(month: Month, spends: Spend[], now: Date) {
  const { total, paid } = billTotals(month);
  const budget = Number(month.budget) || 0;
  const payday = payDay(month);
  const key = cycleKey(now, payday);
  const thisMonth = spentIn(spends, key, payday);
  const spent = total + thisMonth;
  return {
    budget,
    spent,
    pace: paceOf(month, spends, now),
    /** Null until there is a salary. */
    left: leftThisMonth(month, spends, key),
    owed: Math.max(0, total - paid),
    reserved: budget > 0 ? savingsToKeep(month, spends, key) : 0,
    today: spentIn(spends, dayKey(now)),
    paidOut: paid + thisMonth,
    usedPercent: budget > 0 ? Math.min(100, (spent / budget) * 100) : 0,
    paidPercent: budget > 0 ? Math.min(100, ((paid + thisMonth) / budget) * 100) : 0,
  };
}

/**
 * How the month is going: "over" the salary, spending "fast", or "ok". Bills are left out of the pace
 * (rent on the 1st is not overspending): what was spent is compared with what was free to spend.
 */
export function paceOf(month: Month, spends: Spend[], now: Date): "over" | "fast" | "ok" | null {
  const payday = payDay(month);
  const { key, day, days } = cycleOf(now, payday);
  const left = leftThisMonth(month, spends, key);
  if (left === null) return null;
  if (left < 0) return "over";
  const spent = spentIn(spends, key, payday);
  // ponytail: assumes an even month, with 15% slack so the first days don't cry wolf
  return spent > (left + spent) * Math.min(1, day / days + 0.15) ? "fast" : "ok";
}

export type Period = "day" | "week" | "month" | "year";

/** First and last day of the day, week (Sunday first), salary month or year holding `anchor`. */
export function periodRange(period: Period, anchor: string, payday: Pay = 1): [string, string] {
  const y = +anchor.slice(0, 4);
  const m = +anchor.slice(5, 7) - 1;
  const d = +anchor.slice(8, 10);
  if (period === "year") return [`${y}-01-01`, `${y}-12-31`];
  if (period === "month") {
    const [from, to] = cycleRange(cycleKey(new Date(y, m, d || 1), payday), payday);
    return [from, Array.isArray(payday) && anchor > to ? anchor : to];
  }
  if (period === "day") return [anchor, anchor];
  const start = d - new Date(y, m, d).getDay();
  return [dayKey(new Date(y, m, start)), dayKey(new Date(y, m, start + 6))];
}
