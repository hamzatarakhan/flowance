import assert from "node:assert/strict";
import test from "node:test";

import { readable } from "./colour.ts";

test("a deep colour is kept as it is", () => {
  assert.equal(readable("#3f6fd8"), "#3f6fd8");
  assert.equal(readable("#000000"), "#000000");
});

test("a pale colour is deepened, keeping its hue", () => {
  const yellow = readable("#ffee00");
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(yellow.slice(i, i + 2), 16));
  assert.ok(r! < 200 && g! < r! + 1 && b! === 0, yellow);
  assert.notEqual(readable("#ffffff"), "#ffffff");
});
