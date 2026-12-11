
const CACHE_NAME = "medfah-offline-shell-v1";

const SHELL = [
    "./offline-verification.html",
    "./config.js"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("medfah-offline-shell-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        if (request.destination === "script") {
            event.respondWith(
                caches.match(request).then(cached => {
                    if (cached) return cached;

                    return fetch(request).then(response => {
                        if (response.ok) {
                            const copy = response.clone();

                            caches.open(CACHE_NAME).then(cache =>
                                cache.put(request, copy)
                            );
                        }

                        return response;
                    });
                })
            );
        }

        return;
    }

    event.respondWith(
        caches.match(request).then(cached => {
            if (cached) return cached;

            return fetch(request).then(response => {
                if (response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME).then(cache =>
                        cache.put(request, copy)
                    );
                }

                return response;
            }).catch(() => {
                if (request.mode === "navigate") {
                    return caches.match("./offline-verification.html");
                }

                throw new Error("Ressource indisponible hors ligne.");
            });
        })
    );
});
