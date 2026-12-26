// Service worker minimal — nécessaire pour rendre l'application installable
// (critère requis par Chrome/Edge/Android). Il ne met en cache QUE le
// squelette statique de l'app (HTML/manifest/icônes), jamais les données
// Firebase, pour éviter tout risque de désynchronisation du planning de ménage.

const CACHE_NAME = 'menage-vep-shell-v1';
const SHELL_FILES = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // On ne touche qu'aux requêtes GET du même site (squelette de l'app).
  // Tout le reste (Firestore, Auth, appels cross-origin) passe directement
  // par le réseau, sans interception ni cache.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) {
    return;
  }

  // Stratégie "réseau d'abord, cache en secours" : l'app reste toujours à
  // jour quand il y a du réseau, et reste au moins accessible hors-ligne.
  event.respondWith(
    fetch(req)
      .then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        return res;
      })
      .catch(() => caches.match(req))
  );
});
