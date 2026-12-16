// Peek's service worker. Kept free of the DOM/webworker lib clash by typing just what it uses.
type Ext = Event & { waitUntil(p: Promise<unknown>): void }
type PushEv = Ext & { data: { json(): unknown } | null }
type ClickEv = Ext & { notification: Notification }
type WindowClient = { url: string; focus(): Promise<WindowClient>; navigate(url: string): Promise<WindowClient | null> }
const sw = self as unknown as {
  addEventListener(type: 'install' | 'activate', fn: (e: Ext) => void): void
  addEventListener(type: 'push', fn: (e: PushEv) => void): void
  addEventListener(type: 'notificationclick', fn: (e: ClickEv) => void): void
  skipWaiting(): Promise<void>
  registration: ServiceWorkerRegistration
  location: Location
  clients: { claim(): Promise<void>; matchAll(o: object): Promise<WindowClient[]>; openWindow(url: string): Promise<unknown> }
}

sw.addEventListener('install', () => void sw.skipWaiting())
sw.addEventListener('activate', (e) => e.waitUntil(sw.clients.claim()))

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
