
const CACHE_NAME = "controle-gastos-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./192correto.png?v=2",
  "./512correto.png?v=2"
];

const APP_SCOPE = self.registration.scope;
const INDEX_URL = new URL("./index.html", APP_SCOPE).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(
          APP_FILES.map((file) => new URL(file, APP_SCOPE).href)
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => {
        return Promise.all(
          keys
            .filter((key) =>
              key.startsWith("controle-gastos-") &&
              key !== CACHE_NAME
            )
            .map((key) => caches.delete(key))
        );
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Páginas: tenta atualizar pela internet e usa o cache offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, copy);
            });
          }

          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request) ||
            await caches.match(INDEX_URL)
          );
        })
    );

    return;
  }

  // Arquivos: prioriza o cache e busca na internet se necessário.
  event.respondWith(
    caches.match(request)
      .then(async (cached) => {
        if (cached) return cached;

        const response = await fetch(request);

        if (response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, copy);
          });
        }

        return response;
      })
  );
});
