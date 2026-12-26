import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const code = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");

/** What the offline worker answers with, given a network and a saved copy. */
function answer(network: () => Promise<unknown>, saved?: string) {
  const handlers: Record<string, (event: object) => void> = {};
  vm.runInNewContext(code, {
    self: {
      addEventListener: (type: string, run: (event: object) => void) => (handlers[type] = run),
      registration: { scope: "https://app/" },
    },
    caches: { match: async () => saved, open: async () => ({ put() {} }) },
    fetch: network,
    Response: { error: () => "error" },
    URL,
    setTimeout: (run: () => void) => setTimeout(run, 10), // the 4 seconds, shortened
  });
  return new Promise((resolve) =>
    handlers["fetch"]!({
      request: { method: "GET", url: "https://app/", mode: "navigate", headers: new Headers() },
      respondWith: resolve,
      waitUntil() {},
    }),
  );
}

const live = { ok: true, clone: () => live };
const hangs = () => new Promise(() => {});
const later = () => new Promise((done) => setTimeout(() => done(live), 30));

test("the network answers first when it can", async () => {
  assert.equal(await answer(async () => live, "saved"), live);
});

test("a network that hangs, or fails, gets the saved copy", async () => {
  assert.equal(await answer(hangs, "saved"), "saved");
  assert.equal(await answer(() => Promise.reject(new Error("offline")), "saved"), "saved");
});

test("with nothing saved, a slow network is still waited for", async () => {
  assert.equal(await answer(later), live);
});
