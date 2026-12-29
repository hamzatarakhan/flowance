// Getting a backup in and out of the phone. Browser only.
import { makeBackup, readBackup, restore } from "@/core/data";
import { dayKey } from "@/core/ledger";

import { appStore } from "./idb";

type Engine = {
  showConfirm(message: string, label: string, onYes: () => void): void;
  toast(message: string, color?: string): void;
};
const engine = () => window as unknown as Engine;

/** The phone's share sheet where it takes files, a plain download elsewhere. */
export async function saveBackup() {
  const store = appStore();
  const state = await store.load();
  if (!state) return;
  const name = `tahweeshti-${dayKey(new Date())}.json`;
  const json = JSON.stringify(makeBackup(state, await store.months(), new Date()));
  const file = new File([json], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if ((error as Error).name === "AbortError") return; // closed the sheet
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  engine().toast("✓ نزلت النسخة الاحتياطية", "var(--c-day-bd)");
}

async function replaceWith(file: File) {
  try {
    const backup = readBackup(await file.text());
    const date = backup.exportedAt.slice(0, 10);
    engine().showConfirm(
      `ترجّع نسخة ${date}؟<br>كل اللي على هالجهاز هسه بينمسح وبييجي محلّه.`,
      "رجّع النسخة",
      async () => {
        await restore(appStore(), backup);
        // the backup already holds every spend; without this, deleted ones would be merged back
        localStorage.setItem("flowance_daily_restored", "1");
        location.reload();
      },
    );
  } catch {
    engine().toast("هاد مش ملف نسخة من تحويشتي", "var(--c-danger)");
  }
}

/** Must be called straight from a tap, or the file picker will not open. */
export function pickBackup() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.hidden = true;
  input.onchange = () => {
    const file = input.files?.[0];
    input.remove();
    if (file) void replaceWith(file);
  };
  document.body.appendChild(input);
  input.click();
}
