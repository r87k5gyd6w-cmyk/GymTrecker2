// GymTrack: запуск из сохранённой копии, обновление в фоне; остальные файлы — сначала сеть
const CACHE = "gymtrack-v18.23";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "index.html", "app.js?v=18.23"].map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("gymtrack-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // страница открывается сразу из копии (без чёрного экрана), свежая версия скачивается в фоне
  if (req.mode === "navigate") {
    const key = req.url.split("?")[0]; // одна копия страницы на адрес, без параметров
    const net = fetch(req, { cache: "no-cache" }).then(async (res) => {
      if (res.ok) {
        try {
          const c = await caches.open(CACHE);
          const js = (await res.clone().text()).match(/app\.js\?v=[\d.]+/)?.[0];
          if (js && !(await c.match(js))) await c.add(js);
          await c.put(key, res.clone());
        } catch (_) { /* остаётся прежняя копия */ }
      }
      return res;
    });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(key)) || (await c.match("index.html")) || net));
    return;
  }
  // код с номером версии берётся сразу из копии
  if (new URL(req.url).search.startsWith("?v=")) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(req)) || fetch(req).then(async (res) => { if (res.ok) await c.put(req, res.clone()); return res; })));
    return;
  }
  e.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy))); }
        return res;
      })
      .catch(() => caches.open(CACHE).then(async (c) => (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? c.match("index.html") : Response.error())))
  );
});
