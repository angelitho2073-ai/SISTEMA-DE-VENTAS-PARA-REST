// Permite instalar el POS como app y abrirlo aunque internet falle un momento.
// Siempre intenta primero la versión más nueva. Los datos (Supabase) nunca pasan por aquí.
const CACHE = "nortenito-app-v3";
const SHELL = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-maskable.png", "/apple-icon.png", "/fotos/logo.jpg", "/fotos/fondo.jpg"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  const isShell = url.origin === location.origin && (request.mode === "navigate" ? url.pathname === "/" : SHELL.includes(url.pathname));
  const isStyles = url.hostname === "cdn.tailwindcss.com";
  if (request.method !== "GET" || (!isShell && !isStyles)) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok || response.type === "opaque") {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(isStyles ? request.url : url.pathname, copy)));
    }
    return response;
  }).catch(async () => (await caches.match(isStyles ? request.url : url.pathname)) || Response.error()));
});
