/// <reference types="node" />
import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  makeBackup,
  nextMonthKey,
  normalize,
  readBackup,
  restore,
  rollover,
  type Saved,
  type Snapshot,
  type Store,
  emptyState,
  wipe,
} from "./data.ts";

const state: Saved = {
  budget: 800,
  salary: 800,
  onboarded: true,
  month_key: "2026-12",
  cats_order: [{ id: "home", name: "البيت", colorIdx: 0 }],
  cats: {
    home: [
      { id: "1", name: "الإيجار", amount: 220, paid: true, recurring: true },
      { id: "2", name: "تصليح", amount: 30, paid: true },
    ],
    misc: [],
  },
  labels: { home: "البيت" },
  daily: [{ id: "a", name: "قهوة", amount: 2, date: "2026-12-25", group: "home" }],
};

function memory(): Store {
  let current: Saved | null = null;
  const saved = new Map<string, Snapshot>();
  return {
    load: async () => current,
    save: async (s) => void (current = s),
    months: async () => [...saved.values()].sort((a, b) => b.key.localeCompare(a.key)),
    month: async (key) => saved.get(key) ?? null,
    saveMonth: async (key, data) => void saved.set(key, { ...data, key }),
    deleteMonth: async (key) => void saved.delete(key),
  };
}

test("old data gets what the app expects", () => {
  const old = { id: "main", cats: { x: [{ id: "1", name: "n", amount: 1 }] } } as Saved;
  const s = normalize(old, "2026-12");
  assert.equal("id" in s, false);
  assert.deepEqual([s.month_key, s.salary, s.daily, s.cats?.["misc"]], ["2026-12", 0, [], []]);
  assert.equal(s.cats?.["x"]?.[0]?.paid, false);
});

test("a new month keeps repeating bills, unpaid, and every dated spend", () => {
  const next = rollover(state, nextMonthKey("2026-12"), () => "new");
  assert.equal(next.month_key, "2027-01");
  assert.deepEqual(next.cats?.["home"], [
    { id: "new", name: "الإيجار", amount: 220, paid: false, recurring: true },
  ]);
  assert.equal(next.daily?.length, 1);
});

test("a backup comes back as it left, and replaces what was there", async () => {
  const file = JSON.stringify(makeBackup(state, [{ ...state, key: "2026-11" }], new Date()));
  const store = memory();
  await store.saveMonth("2020-01", state);
  await restore(store, readBackup(file));
  assert.deepEqual(
    (await store.months()).map((m) => m.key),
    ["2026-11"],
  );
  const back = await store.load();
  assert.deepEqual(back?.daily, state.daily);
  assert.deepEqual(back?.cats?.["home"]?.[0], state.cats?.["home"]?.[0]);
});

test("erasing leaves an empty month and nothing saved", async () => {
  const store = memory();
  await store.save(state);
  await store.saveMonth("2026-11", state);
  await wipe(store, "2026-12");
  assert.deepEqual(await store.months(), []);
  assert.deepEqual(await store.load(), emptyState("2026-12"));
});

test("a file that is not ours is refused, and markup in names is defused", () => {
  for (const file of ["nonsense", "{}", '{"app":"flowance","version":1,"state":[]}'])
    assert.throws(() => readBackup(file));
  const nasty = makeBackup(
    { daily: [{ id: "a", name: '<img src=x onerror="a()">', amount: 1, date: "2026-12-01" }] },
    [],
    new Date(),
  );
  assert.equal(/[<>"]/.test(readBackup(JSON.stringify(nasty)).state.daily![0]!.name), false);
  const badId = makeBackup({ cats_order: [{ id: "a');alert(1)//", name: "x" }] }, [], new Date());
  assert.throws(() => readBackup(JSON.stringify(badId)));
});

test("sections start empty; data with groups from before keeps the three it was showing", () => {
  assert.deepEqual(emptyState("2026-12").sections, []);
  const old = { cats_order: [{ id: "h", name: "البيت" }], cats: {} };
  assert.deepEqual(
    normalize(old, "2026-12").sections?.map((s) => s.id),
    ["needs", "wants", "save"],
  );
  assert.deepEqual(normalize({ cats: {} }, "2026-12").sections, []);
  assert.deepEqual(normalize({ ...old, sections: [] }, "2026-12").sections, []);
});
