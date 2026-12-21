const CACHE_NAME = 'athlete-iq-offline-v3';
const SCOPE_PATH = new URL('./', self.location.href).pathname;

const CORE_ASSETS = [
  SCOPE_PATH,
  `${SCOPE_PATH}index.html`,
  `${SCOPE_PATH}manifest.webmanifest`,
  `${SCOPE_PATH}mediapipe/pose_landmarker_lite.task`,
  `${SCOPE_PATH}mediapipe/wasm/vision_wasm_internal.js`,
  `${SCOPE_PATH}mediapipe/wasm/vision_wasm_internal.wasm`,
  `${SCOPE_PATH}mediapipe/wasm/vision_wasm_nosimd_internal.js`,
  `${SCOPE_PATH}mediapipe/wasm/vision_wasm_nosimd_internal.wasm`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Network-first for HTML documents so new deployments take effect immediately
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(event.request)
            .then((c) => c || caches.match(`${SCOPE_PATH}index.html`))
        )
    );
    return;
  }

  // Cache-first for versioned assets and local MediaPipe WASM/model files
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
