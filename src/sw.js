/// <reference lib="webworker" />
/* global self, caches */

// Custom service worker. Uses vite-plugin-pwa's injectManifest strategy, so
// `self.__WB_MANIFEST` is replaced at build time with the app-shell precache
// list. We do NOT use workbox-precaching because we need explicit control over
// how Cloudflare Access redirects are handled.

const PRECACHE = 'app-shell-v1'
const SHELL_URL = new URL('index.html', self.registration.scope).toString()

// ── install ─────────────────────────────────────────────────────────────────
// Fetch every precache entry with redirect:'error' so any Access-style login
// redirect aborts the install instead of poisoning the cache with an HTML
// login page masquerading as our app shell.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE)
    const manifest = self.__WB_MANIFEST || []
    for (const entry of manifest) {
      const url = new URL(entry.url, self.registration.scope).toString()
      const req = new Request(url, { redirect: 'error', cache: 'reload' })
      const res = await fetch(req)
      if (!res.ok || res.redirected || res.type !== 'basic') {
        throw new Error(`Precache aborted for ${url} (redirected=${res.redirected}, type=${res.type})`)
      }
      await cache.put(url, res)
    }
  })())
})

// ── activate ────────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k !== PRECACHE).map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})

// ── message ─────────────────────────────────────────────────────────────────
// The app's update-prompt sends SKIP_WAITING when the user accepts an update.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

// ── fetch ───────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)

  // Cross-origin (API worker, product images, etc.) — let the browser handle it.
  if (url.origin !== self.location.origin) return

  // Never intercept Cloudflare Access's own endpoints.
  if (url.pathname.startsWith('/cdn-cgi/')) return

  // Never intercept the app's API path either (defensive: matches the dev proxy).
  if (url.pathname.startsWith('/api/')) return

  // Navigations: network-first with redirect:'manual' so Access → IdP redirects
  // propagate as real browser navigations (URL bar updates, no caching of the
  // login page). Only fall back to the cached shell on network failure.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const netRes = await fetch(req.url, {
          redirect: 'manual',
          credentials: 'include',
        })
        // opaqueredirect: the browser will follow the redirect natively.
        // Any 2xx/3xx/4xx response other than opaqueredirect: serve as-is; do not cache.
        return netRes
      } catch {
        const cache = await caches.open(PRECACHE)
        return (await cache.match(SHELL_URL)) || Response.error()
      }
    })())
    return
  }

  // Same-origin static asset: cache-first from precache, network fallback.
  // Redirected or non-basic network responses are never written to cache.
  event.respondWith((async () => {
    const cached = await caches.match(req)
    if (cached) return cached
    try {
      return await fetch(req)
    } catch {
      return Response.error()
    }
  })())
})
