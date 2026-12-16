import { doc, getDoc, serverTimestamp, writeBatch, type Timestamp } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../lib/firebase'

export type Settings = {
  notifyPosts: boolean
  notifyRequests: boolean
  notifyReactions: boolean
  closeOnly: boolean
  locationDefault: boolean
  requestsFrom: 'link' | 'fof'
}
export type Profile = {
  displayName: string
  username: string
  bio: string
  photoURL: string | null
  city: string | null
  settings: Settings
  stats: { peeks: number; streak: number; lastPeekDate: string | null }
  invitedBy: string | null
  createdAt: Timestamp
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/
export const INVITER_KEY = 'peek.inviter'

export async function uidForUsername(username: string): Promise<string | null> {
  const snap = await getDoc(doc(db, 'usernames', username))
  return snap.exists() ? (snap.data().uid as string) : null
}

export async function uploadAvatar(uid: string, blob: Blob): Promise<string> {
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const r = ref(storage, `avatars/${uid}.${ext}`)
  await uploadBytes(r, blob, { contentType: blob.type, cacheControl: 'public, max-age=86400' })
  return getDownloadURL(r)
}

/** One atomic batch: username claim + profile + friend request to the inviter (the rules require all three together). */
export async function createProfile(
  uid: string,
  p: { displayName: string; username: string; bio: string; photoURL: string | null },
  inviterUid: string | null,
) {
  const b = writeBatch(db)
  b.set(doc(db, 'usernames', p.username), { uid })
  b.set(doc(db, 'users', uid), {
    ...p,
    city: null,
    settings: { notifyPosts: true, notifyRequests: true, notifyReactions: true, closeOnly: false, locationDefault: false, requestsFrom: 'link' },
    stats: { peeks: 0, streak: 0, lastPeekDate: null },
    invitedBy: inviterUid,
    createdAt: serverTimestamp(),
  })
  if (inviterUid) {
    b.set(doc(db, 'friendRequests', `${uid}_${inviterUid}`), { from: uid, to: inviterUid, status: 'pending', createdAt: serverTimestamp() })
  }
  await b.commit()
}
