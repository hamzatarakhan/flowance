// Network first, so a new version shows as soon as it is out; the last copy answers when offline.
const CACHE = "flowance-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).pathname.startsWith("/api/")) return;
  if (req.headers.has("range")) return; // video plays in pieces, which the cache cannot keep
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok || res.type === "opaque") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreVary: true });
        const home = req.mode === "navigate" && (await caches.match(self.registration.scope));
        return hit || home || Response.error();
      }),
  );
});
