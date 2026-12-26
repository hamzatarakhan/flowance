// Network first, so a new version shows as soon as it is out. The last copy answers when offline,
// and also when the network is there but not answering: a weak signal must not hang the app.
const CACHE = "flowance-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).pathname.startsWith("/api/")) return;
  if (req.headers.has("range")) return; // video plays in pieces, which the cache cannot keep
  const net = fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  });
  e.waitUntil(net.catch(() => {})); // a late answer still updates the copy
  const saved = () => caches.match(req, { ignoreVary: true });
  e.respondWith(
    Promise.race([net, new Promise((done) => setTimeout(done, 4000))])
      .then(async (res) => res || (await saved()) || net)
      .catch(async () => {
        const home = req.mode === "navigate" && (await caches.match(self.registration.scope));
        return (await saved()) || home || Response.error();
      }),
  );
});
