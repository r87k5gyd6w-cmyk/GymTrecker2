// GymTrack 18.4.1: запуск из сохранённой копии, обновление в фоне; остальные файлы — сначала сеть
const CACHE = "gymtrack-v18.4.1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([
        "./",
        "index.html",
        "app.js?v=18.4.1"
      ].map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("gymtrack-") && key !== CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // Навигация: показываем сохранённую страницу сразу, сеть обновляет кэш в фоне.
  if (request.mode === "navigate") {
    const network = fetch(request, { cache: "no-cache" }).then(async (response) => {
      if (response.ok) {
        try {
          const cache = await caches.open(CACHE);
          const scriptUrl = (await response.clone().text()).match(/app\.js\?v=[\d.]+/)?.[0];
          if (scriptUrl && !(await cache.match(scriptUrl))) {
            const scriptResponse = await fetch(scriptUrl, { cache: "no-cache" });
            if (scriptResponse.ok) await cache.put(scriptUrl, scriptResponse);
          }
          await cache.put(request, response.clone());
          await cache.put("index.html", response.clone());
        } catch (error) {
          // При ошибке обновления остаётся доступна предыдущая сохранённая копия.
        }
      }
      return response;
    });

    event.waitUntil(network.catch(() => {}));
    event.respondWith(
      caches.open(CACHE).then(async (cache) =>
        (await cache.match(request, { ignoreSearch: true })) ||
        (await cache.match("index.html")) ||
        network
      )
    );
    return;
  }

  // Версионированный JS: сначала кэш, затем сеть с сохранением результата.
  if (new URL(request.url).search.startsWith("?v=")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request, { cache: "no-cache" });
        if (response.ok) await cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  // Остальные ресурсы: сеть сначала, сохранённая копия — при отсутствии сети.
  event.respondWith(
    fetch(request, { cache: "no-cache" })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      .catch(() => caches.open(CACHE).then(async (cache) =>
        (await cache.match(request, { ignoreSearch: true })) || Response.error()
      ))
  );
});
