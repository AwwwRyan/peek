import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging'
import { app, db } from './firebase'

const VAPID = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined
const TOKEN_KEY = 'peek.pushToken' // this device's token, so sign-out can remove it

/** iPhone/iPad Safari only allows web push for an app added to the Home Screen. */
export const needsHomeScreen = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) && !(navigator as { standalone?: boolean }).standalone && !matchMedia('(display-mode: standalone)').matches

export type PushState = 'unsupported' | 'home-screen' | 'default' | 'granted' | 'denied'
export async function pushState(): Promise<PushState> {
  if (!VAPID) return 'unsupported' // not configured yet (see README)
  if (needsHomeScreen()) return 'home-screen'
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !(await isSupported().catch(() => false))) return 'unsupported'
  return Notification.permission as PushState
}

const registerSW = () =>
  navigator.serviceWorker.register(import.meta.env.PROD ? '/sw.js' : '/dev-sw.js?dev-sw', { type: import.meta.env.PROD ? 'classic' : 'module' })

/** Asks permission if needed, then stores this device's token. Returns the resulting permission. */
export async function enablePush(uid: string): Promise<NotificationPermission> {
  const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  if (perm !== 'granted') return perm
  const reg = await registerSW()
  await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg })
  const old = localStorage.getItem(TOKEN_KEY)
  if (old && old !== token) await deleteDoc(doc(db, 'users', uid, 'tokens', old)).catch(() => {})
  await setDoc(doc(db, 'users', uid, 'tokens', token), { updatedAt: serverTimestamp() })
  localStorage.setItem(TOKEN_KEY, token)
  return perm
}

/** On each app start: tokens can rotate, so re-save it when permission is already given. Never prompts. */
export async function syncPush(uid: string) {
  if ((await pushState()) === 'granted') await enablePush(uid).catch(() => {})
}

/** Before sign-out: this device must stop getting the old account's notifications. */
export async function disablePush(uid: string) {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return
  localStorage.removeItem(TOKEN_KEY)
  await Promise.allSettled([deleteDoc(doc(db, 'users', uid, 'tokens', token)), deleteToken(getMessaging(app))])
}
