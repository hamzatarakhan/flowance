import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ESLint } from "eslint";
import globals from "globals";

// public/flowance-app.js is a plain script the compiler never sees, and React calls it by name.
// These catch a function that was removed while something still calls it.
const engine = readFileSync("public/flowance-app.js", "utf8");

test("the engine calls nothing that doesn't exist", async () => {
  const lint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: {
      languageOptions: {
        sourceType: "script",
        globals: {
          ...globals.browser,
          FlowanceCore: "readonly",
          FlowanceStore: "readonly",
          XLSX: "readonly",
          Sortable: "readonly",
        },
      },
      rules: { "no-undef": "error" },
    },
  });
  const [result] = await lint.lintFiles(["public/flowance-app.js"]);
  assert.deepEqual(
    result!.messages.map((m) => `${m.line}: ${m.message}`),
    [],
  );
});

test("every engine function the screens call exists", () => {
  const screens = readdirSync("src/components/flowance", { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => readFileSync(`src/components/flowance/${f}`, "utf8"))
    .join("\n");
  const called = [...screens.matchAll(/(?:\bw\(\)\.|\bw\.|\bh\(")([a-z_A-Z]\w*)\(/g)].map(
    (m) => m[1]!,
  );
  const missing = [...new Set(called)].filter(
    (name) => !new RegExp(`function ${name}\\b|window\\.${name}\\s*=`).test(engine),
  );
  assert.deepEqual(missing, []);
});
