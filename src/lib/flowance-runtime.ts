import type { SyntheticEvent } from "react";

import * as data from "@/core/data";
import * as ledger from "@/core/ledger";
import { appStore, chooseData, isDemo } from "@/data/idb";

/**
 * Bridges the legacy inline `onclick="..."` handlers to React.
 * The app logic lives in /flowance-app.js and registers its functions
 * on the global scope, so the handler body is evaluated there.
 */
export function h(code: string) {
  return (event: SyntheticEvent) => {
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function("event", code);
      fn.call(event.currentTarget, event.nativeEvent);
    } catch (err) {
      console.error("Flowance handler failed:", code, err);
    }
  };
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-flowance="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const el = document.createElement("script");
    el.src = src;
    el.async = false;
    el.dataset["flowance"] = src;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(el);
  });
}

let booted = false;

/** Loads the vendor libraries and the Flowance app logic, once. */
export async function bootFlowance() {
  if (booted) return;
  booted = true;
  // flowance-app.js calls these, so they have to be there before it loads
  await chooseData().catch(() => {});
  Object.assign(window, {
    FlowanceCore: { ...ledger, ...data },
    FlowanceStore: appStore(),
    FlowanceDemo: isDemo(),
  });

  document.documentElement.setAttribute("dir", "rtl");
  document.documentElement.setAttribute("lang", "ar");
  // Set before the scripts load so light-mode users don't see a dark flash.
  const system = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", localStorage.getItem("ftheme_ar") || system);

  // Excel export and dragging are extras: the app must not wait for their servers
  void loadScript("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js").catch(
    () => {},
  );
  void loadScript("https://cdn.jsdelivr.net/npm/sortablejs@1.15.3/Sortable.min.js")
    .then(() => (window as unknown as { initLvSortables?: () => void }).initLvSortables?.())
    .catch(() => {});
  await loadScript(`${import.meta.env.BASE_URL}flowance-app.js`);
  // without this a phone short on space may clear the data on its own
  void navigator.storage?.persist?.().catch(() => {});
  // opens without a network once it has been used (not in development, where it would serve stale files)
  if (import.meta.env.PROD)
    void navigator.serviceWorker?.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
}
