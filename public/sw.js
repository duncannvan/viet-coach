const cacheName = "viet-coach-v5";
const files = [
  "/",
  "/style.css",
  "/app.js",
  "/voices.js",
  "/dashboard.js",
  "/dashboard.css",
  "/content.js",
  "/library.js",
  "/family.js",
  "/lesson.js",
  "/bay.svg",
  "/icon.png",
  "/apple.png",
  "/small.png",
  "/manifest.webmanifest",
];
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith("viet-coach-") && n !== cacheName)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method === "GET" &&
    url.origin === location.origin &&
    files.includes(url.pathname)
  ) {
    event.respondWith(
      caches.match(url.pathname).then((hit) => hit || fetch(event.request)),
    );
  }
});
