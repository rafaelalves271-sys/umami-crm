// Service worker do app Umami.
// Só guarda arquivos estáticos (ícones, CSS, JS). As telas do CRM e da área do
// cliente sempre vêm da internet, para nunca mostrar dados de outra pessoa ou
// desatualizados. Sem internet, aparece a página /offline.html.
const VERSAO = "umami-v1";
const OFFLINE = "/offline.html";
const PRECACHE = [OFFLINE, "/icone-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSAO).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Telas: sempre da rede; sem conexão, mostra o aviso de offline.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }

  // Arquivos do build (têm hash no nome, nunca mudam) e imagens da marca.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/marca/") || /^\/icone-.*\.png$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (cache) =>
          cache ||
          fetch(req).then((resp) => {
            if (resp.ok) {
              const copia = resp.clone();
              caches.open(VERSAO).then((c) => c.put(req, copia));
            }
            return resp;
          }),
      ),
    );
  }
});
