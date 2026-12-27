// Aplikacja otwiera się od razu z pamięci telefonu, także bez internetu. Nowa wersja pobiera się w tle i działa od następnego otwarcia.
const PAMIEC = "smyczek-1", STALE = /^\/(_next\/static\/|icon-|dzwieki\/)/;
const DZWIEKI = [55, 57, 60, 64, 67, 69, 72, 76, 79, 81].map((m) => `/dzwieki/${m}.mp3`);

async function zapisz() {
  const res = await fetch("/", { cache: "no-cache" });
  if (!res.ok || res.redirected) return;
  const c = await caches.open(PAMIEC), html = await res.clone().text();
  const pliki = [...new Set([...(html.match(/\/_next\/static\/[^"'\\\s<>)&]+/g) || []), ...DZWIEKI])];
  await Promise.all(pliki.map(async (p) => (await c.match(p)) || c.add(p)));
  await c.put("/", res); // dopiero gdy są wszystkie pliki, inaczej bez zasięgu otworzyłaby się pusta strona
}

self.addEventListener("install", (e) => e.waitUntil(zapisz().then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((n) => n !== PAMIEC).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
));

self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate" && url.pathname === "/") {
    e.waitUntil(zapisz().catch(() => {}));
    e.respondWith(caches.match("/").then((hit) => hit || fetch(request)));
  } else if (STALE.test(url.pathname)) {
    e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      if (res.ok) { const kopia = res.clone(); e.waitUntil(caches.open(PAMIEC).then((c) => c.put(request, kopia))); }
      return res;
    })));
  }
});
