// The browser's side of the Store. The database and store names hold people's data: never change them.
import type { Saved, Snapshot, Store } from "@/core/data";

function table(database: string, name: string, keyPath: string) {
  let db: Promise<IDBDatabase> | undefined;
  const open = () =>
    (db ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(database, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(name))
          request.result.createObjectStore(name, { keyPath });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }));
  // resolves when the transaction is done, so a write is on disk by then
  return async <T>(
    mode: IDBTransactionMode,
    run: (s: IDBObjectStore) => IDBRequest,
  ): Promise<T> => {
    const transaction = (await open()).transaction(name, mode);
    const request = run(transaction.objectStore(name));
    return new Promise<T>((resolve, reject) => {
      transaction.oncomplete = () => resolve(request.result as T);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  };
}

// The sample year opens only when asked for: /?demo, or the button in the intro and Settings.
// ("flowance_mode2": the old key also held the sample that empty phones used to get on their own.)
const MODE = "flowance_mode2"; // "demo" | "mine"
const asked = () => /[?&]demo\b/.test(location.search);

export const isDemo = () => asked() || localStorage.getItem(MODE) === "demo";

/** Switch between the sample and the person's own data; each has its own databases. */
export function showSample(on: boolean) {
  localStorage.setItem(MODE, on ? "demo" : "mine");
  location.href = location.pathname; // drops ?demo
}

let store: Store | undefined;

/** The app's one store. /?demo has its own databases, so real data is never touched. */
export function appStore(): Store {
  if (store) return store;
  const suffix = isDemo() ? "_demo2" : "";
  // Everyone started empty on 2026-12-25: the old databases are deleted. Never reuse these names.
  for (const old of [
    "flowance_v5",
    "flowance_history_v2",
    "flowance_v5_demo",
    "flowance_history_v2_demo",
  ])
    indexedDB.deleteDatabase(old);
  const state = table("flowance_v6" + suffix, "state", "id");
  const history = table("flowance_history_v3" + suffix, "history", "key");
  return (store = {
    load: async () => (await state<Saved | undefined>("readonly", (s) => s.get("main"))) ?? null,
    save: (data) => state("readwrite", (s) => s.put({ id: "main", ...data })),
    months: async () =>
      (await history<Snapshot[]>("readonly", (s) => s.getAll())).sort((a, b) =>
        b.key.localeCompare(a.key),
      ),
    month: async (key) =>
      (await history<Snapshot | undefined>("readonly", (s) => s.get(key))) ?? null,
    saveMonth: (key, data) => {
      const row: Saved & { id?: unknown; key?: string } = { ...data, key };
      delete row.id;
      return history("readwrite", (s) => s.put(row));
    },
    deleteMonth: (key) => history("readwrite", (s) => s.delete(key)),
  });
}
