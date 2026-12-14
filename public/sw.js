// Service worker for Srivalli Textiles — makes the site installable ("Add to Home Screen")
// and keeps it usable on slow/offline networks via a simple runtime cache.
// It never caches live data (catalog, auth, server functions) so admin changes always show.
const CACHE = "srivalli-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Drop caches from older versions.
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

function isLiveData(url) {
  // Always go to the network for these — never serve a stale copy.
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_serverFn/")
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isLiveData(url)) return; // let the browser handle it normally

  // HTML navigations: always go to the network and never cache them. A cached HTML
  // document points at hashed JS chunks that a later deploy removes, which would load
  // a stale shell and leave the page blank. Only static assets below are cached.
  if (req.mode === "navigate") return;

  event.respondWith(
    (async () => {
      try {
        const res = await fetch(req);
        // Cache successful basic responses (hashed JS/CSS, images, fonts) for offline use.
        if (res && res.status === 200 && res.type === "basic") {
          const cache = await caches.open(CACHE);
          cache.put(req, res.clone());
        }
        return res;
      } catch {
        const cached = await caches.match(req);
        if (cached) return cached;
        throw new Error("offline");
      }
    })(),
  );
});
