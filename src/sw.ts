// Peek's service worker: offline app shell + push notifications.
// Kept free of the DOM/webworker lib clash by typing just what it uses.
type Ext = Event & { waitUntil(p: Promise<unknown>): void }
type FetchEv = Ext & { request: Request; respondWith(r: Promise<Response>): void }
type PushEv = Ext & { data: { json(): unknown } | null }
type ClickEv = Ext & { notification: Notification }
type WindowClient = { url: string; focus(): Promise<WindowClient>; navigate(url: string): Promise<WindowClient | null> }
const sw = self as unknown as {
  addEventListener(type: 'install' | 'activate', fn: (e: Ext) => void): void
  addEventListener(type: 'fetch', fn: (e: FetchEv) => void): void
  addEventListener(type: 'push', fn: (e: PushEv) => void): void
  addEventListener(type: 'notificationclick', fn: (e: ClickEv) => void): void
  skipWaiting(): Promise<void>
  registration: ServiceWorkerRegistration
  location: Location
  clients: { claim(): Promise<void>; matchAll(o: object): Promise<WindowClient[]>; openWindow(url: string): Promise<unknown> }
}

// The build replaces `self.__WB_MANIFEST` (that exact text) with every file of the app.
const files = (self as unknown as { __WB_MANIFEST?: { url: string; revision: string | null }[] }).__WB_MANIFEST ?? []
// addAll() rejects duplicate URLs (the build lists icons and the manifest twice), which would fail the whole install.
const urls = [...new Set(files.map((f) => new URL(f.url, sw.location.origin).href))]
// One cache per build: any changed file gives a new name, and activate drops the old one.
const hash = [...JSON.stringify(files)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 0)
const CACHE = `peek-${(hash >>> 0).toString(36)}`

sw.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(urls)).then(() => sw.skipWaiting())))
sw.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('peek-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => sw.clients.claim()),
  ),
)

// Pages: network first (always the newest build), the cached shell when offline or the network is too slow.
// Built files: from the cache. Everything else (Firebase, photos) goes straight to the network.
const shell = () => caches.match(new URL('/index.html', sw.location.origin).href, { cacheName: CACHE, ignoreVary: true })
sw.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== sw.location.origin) return
  if (req.mode === 'navigate') {
    // On a weak signal a request can hang for a minute without failing: give it 4 s, then use the saved shell.
    const slow = new Promise<Response | undefined>((r) => setTimeout(() => r(shell()), 4000))
    e.respondWith(Promise.race([fetch(req), slow]).then((r) => r ?? fetch(req), async () => (await shell()) ?? Response.error()))
    return
  }
  if (urls.includes(req.url)) e.respondWith(caches.match(req, { cacheName: CACHE, ignoreVary: true }).then((r) => r ?? fetch(req)))
})

// FCM data message: { data: { title, body, url, tag } }. Always show something: iOS drops
// push permission for sites that receive a push without showing a notification.
sw.addEventListener('push', (e) => {
  let d: Record<string, string> = {}
  try {
    const j = (e.data?.json() ?? {}) as { data?: Record<string, string> }
    d = j.data ?? (j as Record<string, string>)
  } catch {
    /* not JSON: show the generic one */
  }
  e.waitUntil(sw.registration.showNotification(d.title || 'Peek', { body: d.body || 'Something new on Peek.', tag: d.tag, data: { url: d.url || '/' } }))
})

// Tap: focus an open Peek window and go to the right screen, or open one.
sw.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL((e.notification.data as { url?: string } | null)?.url || '/', sw.location.origin)
  // Only ever navigate within our own site.
  const target = url.origin === sw.location.origin ? url.href : sw.location.origin + '/'
  e.waitUntil(
    (async () => {
      const wins = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const win = wins.find((w) => new URL(w.url).origin === sw.location.origin)
      if (win) {
        await win.focus()
        await win.navigate(target).catch(() => null)
      } else await sw.clients.openWindow(target)
    })(),
  )
})
