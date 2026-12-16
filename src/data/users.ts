import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, updateDoc, where, writeBatch, type Timestamp } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../lib/firebase'

export type Settings = {
  notifyPosts: boolean
  notifyRequests: boolean
  notifyReactions: boolean
  locationDefault: boolean
}
/** profiles/{uid}: the public card, the only thing other members can read. */
export type Card = {
  displayName: string
  username: string
  bio: string
  photoURL: string | null
  createdAt: Timestamp
}
/** users/{uid}: private to the owner. */
export type Private = {
  city: string | null
  settings: Settings
  stats: { peeks: number; streak: number; lastPeekDate: string | null }
}
/** Your own profile: card + private parts. */
export type Profile = Card & Private

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/

export async function uploadAvatar(uid: string, blob: Blob): Promise<string> {
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const r = ref(storage, `avatars/${uid}.${ext}`)
  await uploadBytes(r, blob, { contentType: blob.type, cacheControl: 'public, max-age=86400' })
  return getDownloadURL(r)
}

/** New profile photo. Same file path every time, so a version param busts cached copies. */
export async function setAvatar(uid: string, blob: Blob) {
  const url = await uploadAvatar(uid, blob)
  await updateDoc(doc(db, 'profiles', uid), { photoURL: `${url}&v=${Date.now()}` })
}

/** Name and bio. The username is fixed once claimed. */
export const updateCard = (uid: string, p: { displayName: string; bio: string }) => updateDoc(doc(db, 'profiles', uid), p)

export const updateSetting = (uid: string, key: keyof Settings, value: boolean) => updateDoc(doc(db, 'users', uid), { [`settings.${key}`]: value })

/** One atomic batch: username claim + public card + private doc (the rules require all three together). */
export async function createProfile(uid: string, p: { displayName: string; username: string; bio: string; photoURL: string | null }) {
  const b = writeBatch(db)
  b.set(doc(db, 'usernames', p.username), { uid })
  b.set(doc(db, 'profiles', uid), { ...p, createdAt: serverTimestamp() })
  b.set(doc(db, 'users', uid), {
    city: null,
    settings: { notifyPosts: true, notifyRequests: true, notifyReactions: true, locationDefault: false },
    stats: { peeks: 0, streak: 0, lastPeekDate: null },
    createdAt: serverTimestamp(),
  })
  await b.commit()
}

export type Person = { uid: string; card: Card }
const people = (s: Awaited<ReturnType<typeof getDocs>>) => s.docs.map((d) => ({ uid: d.id, card: d.data() as Card }))

/** The newest members, newest first (the rules cap a page at 20). */
export const recentMembers = async (n = 10): Promise<Person[]> =>
  people(await getDocs(query(collection(db, 'profiles'), orderBy('createdAt', 'desc'), limit(n))))

/** Members whose username starts with `prefix`, alphabetically. */
export const searchUsernames = async (prefix: string, n = 10): Promise<Person[]> =>
  people(await getDocs(query(collection(db, 'profiles'), where('username', '>=', prefix), where('username', '<', prefix + ''), orderBy('username'), limit(n))))
