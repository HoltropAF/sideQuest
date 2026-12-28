// The build fills in these two. While developing they stay as they are.
const BUILD = "__BUILD__";
const PRECACHE = /*__PRECACHE__*/[];
const CACHE = `sidequest-${BUILD}`;

// The whole app is stored before this worker counts as installed. It then waits:
// it takes over when the person accepts the update or closes the app.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" })))));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("sidequest-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// A page from the network when it answers in time, else the stored one. The
// stored page is never replaced, so it always matches the stored files.
async function page(request) {
  const stored = (await caches.open(CACHE)).match("/");
  const network = fetch(request);
  try {
    const response = await Promise.race([network, new Promise((_, reject) => setTimeout(() => reject(new Error("slow")), 4000))]);
    if (response.ok) return response;
    return (await stored) || response;
  } catch {
    return (await stored) || network;
  }
}

async function file(request) {
  const cache = await caches.open(CACHE);
  const stored = await cache.match(request, { ignoreVary: true });
  if (stored) return stored;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone()).catch(() => {});
  return response;
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname === "/version.json" || url.pathname === "/sw.js") return;
  event.respondWith(event.request.mode === "navigate" ? page(event.request) : file(event.request));
});
