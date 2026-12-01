const CACHE_NAME = 'as-logiedu-shell-v4';
const APP_SHELL = [
    new Request(new URL('/', self.location.origin), { credentials: 'omit' }),
    '/images/logo.png',
    '/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key)),
            ),
        ),
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    const isPublicAsset = url.pathname.startsWith('/build/')
        || url.pathname.startsWith('/images/')
        || url.pathname === '/manifest.webmanifest';

    event.respondWith(
        fetch(request)
            .then((response) => {
                if (isPublicAsset && response.ok && !response.redirected && !response.headers.get('Cache-Control')?.includes('no-store')) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                }

                return response;
            })
            .catch(async () => {
                const cache = await caches.open(CACHE_NAME);
                const cached = isPublicAsset ? await cache.match(request) : await cache.match('/');
                return (isPublicAsset || request.mode === 'navigate') && cached ? cached : Response.error();
            }),
    );
});
