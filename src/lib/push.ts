import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { app, db } from './firebase'
import { isIOS, isStandalone } from './install'

const VAPID = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined
const KEY = 'peek.push' // { uid, token } saved by this device, so sign-out (or the next account) can retire it
type Saved = { uid: string; token: string }
const saved = (): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
// Loaded only when push is actually used, to keep it out of the startup bundle.
const fcm = () => import('firebase/messaging')

/** iPhone/iPad Safari only allows web push for an app added to the Home Screen. */
export const needsHomeScreen = () => isIOS() && !isStandalone()

export type PushState = 'unsupported' | 'home-screen' | 'default' | 'granted' | 'denied'
export async function pushState(): Promise<PushState> {
  if (!VAPID) return 'unsupported' // not configured yet (see README)
  if (needsHomeScreen()) return 'home-screen'
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported'
  if (!(await fcm().then((m) => m.isSupported(), () => false))) return 'unsupported'
  return Notification.permission as PushState
}

/** Our one service worker: offline cache + notifications. Classic script in production, module in dev. */
export const registerSW = () =>
  navigator.serviceWorker.register(import.meta.env.PROD ? '/sw.js' : '/dev-sw.js?dev-sw', { type: import.meta.env.PROD ? 'classic' : 'module' })

/** This device's current token. Passing our registration also tells the SDK which worker to use for deleteToken. */
async function currentToken() {
  const reg = await registerSW()
  await navigator.serviceWorker.ready
  const { getMessaging, getToken } = await fcm()
  return getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg })
}

/** Kills this device's token at FCM, so any account doc still holding it stops receiving (and gets pruned on send). */
async function retireToken() {
  await currentToken()
  const { getMessaging, deleteToken } = await fcm()
  await deleteToken(getMessaging(app))
}

/** Asks permission if needed, then stores this device's token. Returns the resulting permission. */
export async function enablePush(uid: string): Promise<NotificationPermission> {
  const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  if (perm !== 'granted') return perm
  const prev = saved()
  // Another account's token is still on this device (its sign-out cleanup didn't finish): never share it.
  if (prev && prev.uid !== uid) await retireToken()
  const token = await currentToken()
  if (prev?.uid === uid && prev.token !== token) await deleteDoc(doc(db, 'users', uid, 'tokens', prev.token)).catch(() => {})
  await setDoc(doc(db, 'users', uid, 'tokens', token), { updatedAt: serverTimestamp() })
  localStorage.setItem(KEY, JSON.stringify({ uid, token } satisfies Saved))
  return perm
}

/** On each app start: tokens can rotate, so re-save it when permission is already given. Never prompts. */
export async function syncPush(uid: string) {
  if ((await pushState()) === 'granted') await enablePush(uid).catch(() => {})
}

/** Before sign-out: this device must stop getting this account's notifications. */
export async function disablePush() {
  const prev = saved()
  if (!prev) return
  const results = await Promise.allSettled([deleteDoc(doc(db, 'users', prev.uid, 'tokens', prev.token)), retireToken()])
  // Keep the record if anything failed, so the next account's enablePush retires the token first.
  if (results.every((r) => r.status === 'fulfilled')) localStorage.removeItem(KEY)
}
