import { useSyncExternalStore } from 'react'

/** Chrome/Edge/Android's install prompt. Imported from main.tsx so the listener exists before the event fires. */
type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: InstallPrompt | null = null
const subs = new Set<() => void>()
const notify = () => subs.forEach((f) => f())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault() // we offer it from the install sheet instead of the browser's mini-bar
  deferred = e as InstallPrompt
  notify()
})
window.addEventListener('appinstalled', () => {
  deferred = null
  notify()
})

/** iPhone/iPad (iPadOS reports itself as a Mac, but has touch). */
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Opened from the Home Screen / as an installed app. */
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone

/** Whether the browser's own install prompt is ready to show. */
export const useCanPrompt = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => !!deferred,
  )

/** Shows the browser's install prompt. True if the person installed. */
export async function promptInstall() {
  const p = deferred
  if (!p) return false
  deferred = null // a prompt can only be used once
  notify()
  await p.prompt()
  return (await p.userChoice).outcome === 'accepted'
}
