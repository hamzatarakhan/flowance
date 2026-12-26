import { strict as assert } from "node:assert";
import { test } from "node:test";

import { nudge } from "./nudges.ts";

const at = (day: number) => new Date(2026, 11, day);
const spend = (amount: number, day: number) => ({
  id: "s" + day + amount,
  name: "x",
  amount,
  date: `2026-12-${String(day).padStart(2, "0")}`,
});
const month = { budget: 800 };

test("no salary, no message", () => assert.equal(nudge({}, [], at(5)), null));

test("each situation gets its own message", () => {
  const says = (spends: ReturnType<typeof spend>[], day: number, part: RegExp) =>
    assert.match(nudge(month, spends, at(day))!.text, part);
  says([spend(900, 5)], 20, /راتب|الراتب/); // over the salary
  says([spend(200, 20)], 20, /200 دينار/); // a big day
  says([spend(500, 2)], 8, /الشهر/); // half gone, early in the month
  says([spend(720, 2)], 15, /80 دينار/); // little left, many days
  says([], 2, /تتصدق|وتصدّق/); // salary day
  says([spend(100, 2)], 29, /ادخار/); // the month ends with money left
  says([], 15, /ما صرفت/); // a quiet day
  says([spend(100, 2), spend(10, 15)], 15, /تمام|موزون|صح/); // all is well
});
