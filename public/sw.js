const CACHE_NAME = "expenses-tracker-offline-v5";
const NAV_TIMEOUT_MS = 1500;
const BUILT_ASSETS = [];
const SHELL_URLS = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
];

async function precacheShellAndAssets() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(SHELL_URLS);

  const assetSet = new Set(BUILT_ASSETS);
  try {
    const homeResponse = await fetch("/", { cache: "reload" });
    if (homeResponse.ok) {
      await cache.put("/", homeResponse.clone());
      const html = await homeResponse.text();
      const matches = html.match(/\/assets\/[A-Za-z0-9_.\-/]+/g) || [];
      for (const match of matches) assetSet.add(match);
    }
  } catch {
    // Ignore if offline during SW update; static shell URLs and BUILT_ASSETS remain cached.
  }

  if (assetSet.size > 0) {
    await Promise.allSettled(Array.from(assetSet).map((assetUrl) => cache.add(assetUrl)));
  }
}

async function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShellAndAssets().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetchWithTimeout(request, NAV_TIMEOUT_MS)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match("/");
          return cached || new Response("Offline", { status: 503, statusText: "Offline" });
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached && url.pathname.startsWith("/assets/")) {
        return cached;
      }
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    }),
  );
});
