/// <reference types="node" />
// Run: npm test
import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  billTotals,
  cycleKey,
  cycleOf,
  cycleRange,
  salaryLabel,
  dailyAllowance,
  dayLabel,
  homeSummary,
  inMonth,
  monthLabel,
  leftThisMonth,
  monthBreakdown,
  parseExpenseLine,
  sectionSummary,
  sectionOf,
  paceOf,
  suggestGroup,
  toWestern,
  yearTotals,
  type Month,
  type Spend,
  dailyLimit,
  periodRange,
} from "./ledger.ts";

const month: Month = {
  sections: [],
  budget: 800,
  salary: 800,
  cats_order: [{ id: "home", name: "البيت", colorIdx: 1 }],
  cats: {
    home: [
      { id: "1", name: "الإيجار", amount: 220, paid: true },
      { id: "2", name: "نت", amount: 20 },
    ],
    misc: [{ id: "3", name: "قديم", amount: 5, paid: true }],
  },
};
const spends: Spend[] = [
  { id: "a", name: "قهوة", amount: 2.5, date: "2026-12-25", group: "home" },
  { id: "b", name: "بنزين", amount: 10, date: "2026-11-30" },
];

test("what is left counts owed bills and only this month's spends", () => {
  assert.deepEqual(billTotals(month), { total: 240, paid: 220, count: 2, paidCount: 1 });
  assert.equal(leftThisMonth(month, spends, "2026-12"), 557.5);
  assert.equal(leftThisMonth({ ...month, budget: 0 }, spends, "2026-12"), null);
});

test("the daily allowance includes today", () => {
  assert.deepEqual(dailyAllowance(70, new Date(2026, 11, 25)), { daysLeft: 7, perDay: 10 });
  assert.equal(dailyAllowance(70, new Date(2026, 11, 31)).daysLeft, 1);
});

test("the breakdown keeps owed bills apart from money gone", () => {
  const r = monthBreakdown(month, month, spends, "2026-12");
  assert.deepEqual([r.bills, r.daily, r.due, r.total], [220, 2.5, 20, 222.5]);
  assert.deepEqual(
    r.groups.map((g) => [g.name, g.total]),
    [["البيت", 222.5]],
  );
  assert.equal(yearTotals(month, 2.5).total, 247.5);
});

test("Arabic digits and several spends in one line", () => {
  assert.equal(toWestern("٨٫٥"), "8.5");
  assert.deepEqual(parseExpenseLine("قهوة 2.5 وبنزين 20"), [
    { name: "قهوة", amount: 2.5 },
    { name: "بنزين", amount: 20 },
  ]);
});

test("a group is suggested from memory, then from the word", () => {
  assert.equal(suggestGroup("قهوة", month, spends), "home");
  assert.equal(suggestGroup("شاورما", month, spends), "new:أكل وشرب");
  assert.equal(suggestGroup("خبز", month, spends), "home");
  assert.equal(suggestGroup("هدية", month, spends), null);
});

test("the home screen: what is left, owed, spent today, and the last three spends", () => {
  const spends: Spend[] = [
    { id: "a", name: "قهوة", amount: 2, date: "2026-12-25" },
    { id: "b", name: "تكسي", amount: 3, date: "2026-12-24" },
    { id: "c", name: "قديم", amount: 100, date: "2026-11-30" },
    { id: "d", name: "عصير", amount: 1, date: "2026-12-25" },
  ];
  const s = homeSummary({ ...month, sections: [] }, spends, new Date(2026, 11, 25));
  assert.equal(s.spent, 246);
  assert.equal(s.left, 554);
  assert.equal(s.owed, 20);
  assert.equal(s.today, 3);
  assert.equal(s.paidOut, 226);
  assert.equal(s.usedPercent, 30.75);
  assert.equal(homeSummary({}, [], new Date()).left, null);
  assert.equal(monthLabel("2026-12"), "ديسمبر 2026");
  assert.equal(dayLabel("2026-12-25"), "الجمعة 25 ديسمبر");
});

test("sections take their share, hold bills and spends, and keep saving aside", () => {
  const home = {
    budget: 800,
    cats_order: [
      { id: "h", name: "البيت" },
      { id: "f", name: "مطاعم وقهوة" },
      { id: "j", name: "جمعية" },
    ],
    cats: {
      h: [{ id: "1", name: "إيجار", amount: 220, paid: true }],
      j: [{ id: "2", name: "دور", amount: 100 }],
    },
  };
  const spends = [{ id: "s", name: "قهوة", amount: 2, date: "2026-12-26", group: "f" }];
  assert.deepEqual(
    sectionSummary(home, spends, "2026-12").map((s) => [s.id, s.amount, s.used, s.owed]),
    [
      ["needs", 400, 220, 0],
      ["wants", 240, 2, 0],
      ["save", 160, 100, 100],
    ],
  );
  // ticking a bill moves it from owed to spent, and what is left stays the same
  const ticked = { ...home, cats: { h: home.cats.h, j: [{ ...home.cats.j[0]!, paid: true }] } };
  const save = sectionSummary(ticked, spends, "2026-12")[2]!;
  assert.deepEqual([save.used, save.owed], [100, 0]);
  assert.equal(leftThisMonth(ticked, spends, "2026-12"), leftThisMonth(home, spends, "2026-12"));
  // 800 - 320 bills - 2 spent - 60 still to save
  assert.equal(leftThisMonth(home, spends, "2026-12"), 418);
  // nothing is held back until saving is asked for, and unmet saving never reads as overspending
  const noSaving = { ...home, cats_order: home.cats_order.slice(0, 2), cats: { h: home.cats.h } };
  assert.equal(leftThisMonth(noSaving, spends, "2026-12"), 578);
  const big = [{ id: "save", name: "ادخار", limit: 200, save: true }];
  assert.equal(leftThisMonth({ ...home, budget: 340, sections: big }, spends, "2026-12"), 0);
});

test("pace compares what was spent with what was free, not with the bills", () => {
  const home = {
    budget: 800,
    sections: [],
    cats_order: [{ id: "h", name: "البيت" }],
    cats: { h: [{ id: "1", name: "إيجار", amount: 400, paid: true }] },
  };
  const day = (amount: number) => [{ id: "s", name: "x", amount, date: "2026-12-02" }];
  assert.equal(paceOf(home, day(40), new Date(2026, 11, 2)), "ok");
  assert.equal(paceOf(home, day(200), new Date(2026, 11, 2)), "fast");
  assert.equal(paceOf(home, day(500), new Date(2026, 11, 2)), "over");
  assert.equal(paceOf({ ...home, budget: 0 }, day(1), new Date(2026, 11, 2)), null);
});

test("dailyLimit: salary less the bills, over the days of the month", () => {
  const month = {
    budget: 800,
    cats_order: [{ id: "home", name: "البيت" }],
    cats: { home: [{ id: "r", name: "إيجار", amount: 180, paid: false, recurring: true }] },
  };
  assert.equal(dailyLimit(month, "2026-12"), 620 / 31);
  assert.equal(dailyLimit({ ...month, budget: 0 }, "2026-12"), null);
  assert.equal(dailyLimit({ ...month, budget: 100 }, "2026-12"), 0);
});

test("periodRange covers the day, week, month and year around a date", () => {
  assert.deepEqual(periodRange("day", "2026-12-26"), ["2026-12-26", "2026-12-26"]);
  assert.deepEqual(periodRange("week", "2026-12-26"), ["2026-12-20", "2026-12-26"]);
  assert.deepEqual(periodRange("week", "2027-01-01"), ["2026-12-27", "2027-01-02"]);
  assert.deepEqual(periodRange("month", "2026-02-10"), ["2026-02-01", "2026-02-28"]);
  assert.deepEqual(periodRange("year", "2026-02-10"), ["2026-01-01", "2026-12-31"]);
});

test("a section takes its own percentage, and a group with no section stays in none", () => {
  const groups = [
    { id: "j", name: "جمعية" },
    { id: "h", name: "البيت" },
  ];
  const month = { budget: 1000, cats_order: groups, cats: {} };
  const mine = [{ id: "save", name: "ادخار", limit: null, share: 10, save: true }];
  assert.equal(sectionSummary({ ...month, sections: mine }, [], "2026-12")[0]!.amount, 100);
  // saving asked for at a percentage is held back even before a group is made for it
  assert.equal(leftThisMonth({ ...month, cats_order: [], sections: mine }, [], "2026-12"), 900);
  assert.equal(sectionOf(groups[1]!, mine), "");
  assert.equal(sectionOf(groups[0]!, []), "");
});

test("a salary month runs from one salary day to the next", () => {
  // late in the month: the 25th's salary pays for the month after it
  assert.equal(cycleKey(new Date(2026, 11, 24), 25), "2026-12");
  assert.equal(cycleKey(new Date(2026, 11, 25), 25), "2027-01");
  assert.deepEqual(cycleRange("2027-01", 25), ["2026-12-25", "2027-01-24"]);
  // early in the month: it keeps its own month until the next one
  assert.equal(cycleKey(new Date(2026, 11, 3), 5), "2026-11");
  assert.deepEqual(cycleRange("2026-12", 5), ["2026-12-05", "2027-01-04"]);
  // the 1st is the calendar month, and the 31st arrives on a short month's last day
  assert.deepEqual(cycleRange("2026-12", 1), ["2026-12-01", "2026-12-31"]);
  assert.equal(cycleKey(new Date(2026, 1, 28), 31), "2026-03");
  const { day, days, daysLeft } = cycleOf(new Date(2026, 11, 27), 25);
  assert.deepEqual([day, days, daysLeft], [3, 31, 29]);
  assert.equal(salaryLabel("2027-01", 25), "25 ديسمبر – 24 يناير");
});

test("with a salary day, spends count in the salary month they fall in", () => {
  const month = { budget: 800, payday: 25, cats: { misc: [] }, cats_order: [] };
  const spends = [
    { id: "a", name: "قبل الراتب", amount: 30, date: "2026-12-24" },
    { id: "b", name: "بعده", amount: 10, date: "2026-12-26" },
  ];
  const home = homeSummary(month, spends, new Date(2026, 11, 27));
  assert.equal(home.left, 790);
  assert.equal(home.spent, 10);
});

test("a half or a quarter belongs to the number before it", () => {
  assert.deepEqual(parseExpenseLine("اشتريت قهوة ب 2 وبيض ب 3 ونص"), [
    { name: "قهوة", amount: 2 },
    { name: "بيض", amount: 3.5 },
  ]);
  assert.deepEqual(parseExpenseLine("قهوة بـ3 دنانير وربع"), [{ name: "قهوة", amount: 3.25 }]);
});

test("a salary with no fixed day starts its month only when it lands", () => {
  const dates = ["2026-10-27", "2026-11-30"];
  const day = (key: string) => new Date(key + "T12:00:00");
  assert.equal(cycleKey(day("2026-11-29"), dates), "2026-11");
  assert.equal(cycleKey(day("2026-11-30"), dates), "2026-12");
  // late: the month keeps running, and stretches to today
  assert.equal(cycleKey(day("2027-01-06"), dates), "2026-12");
  assert.deepEqual(cycleOf(day("2027-01-06"), dates).daysLeft, 1);
  assert.deepEqual(cycleRange("2026-11", dates), ["2026-10-27", "2026-11-29"]);
  // two salaries never pay for the same month
  assert.equal(cycleKey(day("2027-01-02"), [...dates, "2027-01-02"]), "2027-01");
  assert.ok(inMonth("2027-01-01", "2026-12", [...dates, "2027-01-02"]));
  // a day before the first one on record still falls in an earlier month
  assert.equal(cycleKey(day("2026-10-26"), dates), "2026-10");
});
