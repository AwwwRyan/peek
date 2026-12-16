import { collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Card } from './users'

export type FriendRequest = { id: string; from: string; to: string }
export type Friend = { uid: string; close: boolean }

const TTL = 5 * 60_000
const profiles = new Map<string, { at: number; p: Promise<Card | null> }>()
/** Short-lived cache of public cards, so lists don't re-read them on every render. */
export function profileOf(uid: string) {
  const hit = profiles.get(uid)
  if (hit && Date.now() - hit.at < TTL) return hit.p
  const p = getDoc(doc(db, 'profiles', uid)).then((s) => (s.exists() ? (s.data() as Card) : null), () => null)
  p.then((v) => v === null && profiles.delete(uid)) // don't remember failures; retry next time
  profiles.set(uid, { at: Date.now(), p })
  return p
}
/** Called when the signed-in account changes, so one account never sees another's cached reads. */
export const clearProfileCache = () => profiles.clear()

export const watchIncoming = (me: string, cb: (r: FriendRequest[]) => void, onError?: () => void) =>
  onSnapshot(query(collection(db, 'friendRequests'), where('to', '==', me), where('status', '==', 'pending')), (s) => cb(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequest, 'id'>) }))), onError)

export const watchFriends = (me: string, cb: (f: Friend[]) => void, onError?: () => void) =>
  onSnapshot(collection(db, 'users', me, 'friends'), (s) => cb(s.docs.map((d) => ({ uid: d.id, close: !!d.data().close }))), onError)

/** Requests I sent that are still waiting. A declined one is deleted, so you can ask again. */
export const watchOutgoing = (me: string, cb: (to: string[]) => void) =>
  onSnapshot(query(collection(db, 'friendRequests'), where('from', '==', me)), (s) => cb(s.docs.map((d) => d.data().to as string)))

export type Relation = 'self' | 'friend' | 'sent' | 'received' | 'none'

export const sendRequest = (me: string, to: string) =>
  setDoc(doc(db, 'friendRequests', `${me}_${to}`), { from: me, to, status: 'pending', createdAt: serverTimestamp() })

export function accept(me: string, from: string) {
  const b = writeBatch(db)
  b.set(doc(db, 'users', me, 'friends', from), { since: serverTimestamp(), close: false })
  b.set(doc(db, 'users', from, 'friends', me), { since: serverTimestamp(), close: false })
  b.delete(doc(db, 'friendRequests', `${from}_${me}`))
  return b.commit()
}

export const decline = (me: string, from: string) => deleteDoc(doc(db, 'friendRequests', `${from}_${me}`))
