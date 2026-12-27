// Turned into dist/sw.js by src/offline.ts, which fills in the two constants.
declare const BUILD_VERSION: string;
declare const BUILD_FILES: string[];
declare const self: ServiceWorkerGlobalScope;

const CACHE = `knusper-${BUILD_VERSION}`;
const SLOW_NETWORK_MS = 2500;

async function saveEverything() {
  const cache = await caches.open(CACHE);
  await cache.addAll(BUILD_FILES.map((url) => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
}

async function removeOldVersions() {
  const old = (await caches.keys()).filter((key) => key.startsWith('knusper-') && key !== CACHE);
  await Promise.all(old.map((key) => caches.delete(key)));
  await self.clients.claim();
}

/** Pages: newest version first, saved copy when offline or when the kitchen Wi-Fi is slow. */
async function loadPage(request: Request): Promise<Response> {
  const saved = await caches.match(request, { ignoreSearch: true });
  if (!saved) return fetch(request);
  const { promise: tooSlow, resolve } = Promise.withResolvers<Response>();
  setTimeout(() => {
    resolve(saved);
  }, SLOW_NETWORK_MS);
  return Promise.race([fetch(request).catch(() => saved), tooSlow]);
}

const loadFile = async (request: Request): Promise<Response> => (await caches.match(request)) ?? fetch(request);

self.addEventListener('install', (event) => {
  event.waitUntil(saveEverything());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldVersions());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? loadPage(request) : loadFile(request));
});
