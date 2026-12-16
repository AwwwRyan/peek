import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Profile } from './users'

export type FriendRequest = { id: string; from: string; to: string; via?: string }
export type Friend = { uid: string; close: boolean }

const TTL = 5 * 60_000
const profiles = new Map<string, { at: number; p: Promise<Profile | null> }>()
/** Short-lived cache so lists don't re-read profiles on every render, but streaks don't go stale for days. */
export function profileOf(uid: string) {
  const hit = profiles.get(uid)
  if (hit && Date.now() - hit.at < TTL) return hit.p
  const p = getDoc(doc(db, 'users', uid)).then((s) => (s.exists() ? (s.data() as Profile) : null), () => null)
  p.then((v) => v === null && profiles.delete(uid)) // don't remember failures; retry next time
  profiles.set(uid, { at: Date.now(), p })
  return p
}
/** Called when the signed-in account changes, so one account never sees another's cached reads. */
export const clearProfileCache = () => profiles.clear()

export const watchIncoming = (me: string, cb: (r: FriendRequest[]) => void) =>
  onSnapshot(query(collection(db, 'friendRequests'), where('to', '==', me), where('status', '==', 'pending')), (s) => cb(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequest, 'id'>) }))))

export const watchFriends = (me: string, cb: (f: Friend[]) => void) =>
  onSnapshot(collection(db, 'users', me, 'friends'), (s) => cb(s.docs.map((d) => ({ uid: d.id, close: !!d.data().close }))))

export type Relation = 'self' | 'friend' | 'sent' | 'received' | 'none'
export async function relationTo(me: string, uid: string): Promise<Relation> {
  if (uid === me) return 'self'
  const [f, sent, recv] = await Promise.all([
    getDoc(doc(db, 'users', me, 'friends', uid)),
    getDoc(doc(db, 'friendRequests', `${me}_${uid}`)).catch(() => null),
    getDoc(doc(db, 'friendRequests', `${uid}_${me}`)).catch(() => null),
  ])
  const pending = (s: typeof sent) => s?.exists() && s.data().status === 'pending'
  return f.exists() ? 'friend' : sent?.exists() ? 'sent' : pending(recv) ? 'received' : 'none'
}

function create(me: string, to: string, via?: string) {
  const b = writeBatch(db)
  b.set(doc(db, 'friendRequests', `${me}_${to}`), { from: me, to, status: 'pending', createdAt: serverTimestamp(), ...(via ? { via } : {}) })
  return b.commit()
}

/**
 * Sends a request. If the person only accepts friends of friends, the rules reject the plain request,
 * so we look for a mutual friend and retry naming them. Returns false when there is none.
 */
export async function sendRequest(me: string, to: string, myFriends: string[]): Promise<boolean> {
  try {
    await create(me, to)
    return true
  } catch (e) {
    if ((e as { code?: string }).code !== 'permission-denied') throw e
    // shortcut: one read per friend; fine for a friend group, use a Function if friend lists reach the hundreds.
    for (const f of myFriends) {
      if ((await getDoc(doc(db, 'users', f, 'friends', to)).catch(() => null))?.exists()) {
        await create(me, to, f)
        return true
      }
    }
    return false
  }
}

export function accept(me: string, from: string) {
  const b = writeBatch(db)
  b.set(doc(db, 'users', me, 'friends', from), { since: serverTimestamp(), close: false })
  b.set(doc(db, 'users', from, 'friends', me), { since: serverTimestamp(), close: false })
  b.delete(doc(db, 'friendRequests', `${from}_${me}`))
  return b.commit()
}

export const decline = (me: string, from: string) => updateDoc(doc(db, 'friendRequests', `${from}_${me}`), { status: 'declined' })
