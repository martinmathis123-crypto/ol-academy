/* OL Academy sans réseau : garde la dernière page ouverte dans le téléphone.
   Le réseau passe toujours en premier ; la copie sert s'il manque ou s'il met plus de 4 secondes.
   Aucune donnée personnelle ici : seulement la page et l'icône. */
const CACHE = 'ol-academy-1', PAGE = 'page', ICONE = 'icone';
const base = new URL('./', self.location).pathname;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(garde(fetch(base, {cache: 'reload'}), PAGE).catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ol-academy-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const cle = nom => new URL('hors-reseau/' + nom, self.location).href;
async function garde(demande, nom) {
  const r = await demande;
  if (r.ok) await (await caches.open(CACHE)).put(cle(nom), r.clone());
  return r;
}
async function sert(e, nom) {
  const net = garde(fetch(e.request), nom);
  e.waitUntil(net.catch(() => {}));
  const copie = await (await caches.open(CACHE)).match(cle(nom));
  if (!copie) return net;
  const attente = new Promise(ok => setTimeout(() => ok(copie), 4000));
  return Promise.race([net.catch(() => copie), attente]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate' && (u.pathname === base || u.pathname === base + 'index.html')) e.respondWith(sert(e, PAGE));
  else if (u.pathname === base + 'icone.png') e.respondWith(sert(e, ICONE));
});
