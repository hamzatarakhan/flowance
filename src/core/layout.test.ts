import assert from "node:assert/strict";
import test from "node:test";

import { arrange, move } from "./layout.ts";

const all = ["salary", "message", "list", "recent"];

test("a page nobody arranged keeps its own order, with the extra block off", () => {
  assert.deepEqual(arrange(null, all, ["recent"]), { order: all, off: ["recent"] });
});

test("a saved order survives blocks coming and going", () => {
  const saved = { order: ["list", "gone", "salary"], off: ["salary", "gone"] };
  assert.deepEqual(arrange(saved, all, ["recent"]), {
    order: ["list", "salary", "message", "recent"],
    off: ["salary", "recent"],
  });
});

test("a block switched on stays on", () => {
  assert.deepEqual(arrange({ order: all, off: [] }, all, ["recent"]).off, []);
});

test("moving a block", () => {
  assert.deepEqual(move(all, 2, 0), ["list", "salary", "message", "recent"]);
});
