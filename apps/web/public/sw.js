// Minimal service worker: makes the site installable and shows /offline when a page cannot be reached.
//
// Safety rules (do not relax them):
// - Only top-level page navigations are handled. API calls, Supabase requests, payments, scripts and images always
//   go straight to the network, so nothing stale or signed-in is ever served from this cache.
// - Only the /offline page is cached.
// - Bump CACHE when this file changes in a way that needs old caches cleared.
const CACHE = "glamora-offline-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add("/offline")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;
  event.respondWith(fetch(request).catch(() => caches.match("/offline").then((res) => res || Response.error())));
});
