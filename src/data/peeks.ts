import {
  collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, startAfter, where,
  type QueryDocumentSnapshot, type Timestamp,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../lib/firebase'
import type { Draft } from '../lib/draft'

export const MOODS = ['cozy', 'hyped', 'sleepy', 'focused', 'chill', 'meh'] as const
export type Mood = (typeof MOODS)[number]

export type Peek = {
  id: string
  authorId: string
  backPath: string
  frontPath: string
  caption: string
  mood: Mood
  area: string | null
  audience: 'all' | 'some' // some = only the friends in `recipients`
  recipients: string[]
  createdAt: Timestamp | null
}

const ext = (b: Blob) => (b.type === 'image/webp' ? 'webp' : 'jpg')

/** Photos first, then the doc, so a Peek never appears without its images. Each attempt uses a fresh id. */
export async function sendPeek(uid: string, d: Draft, p: { caption: string; mood: Mood; area: string | null; audience: 'all' | 'some'; recipients: string[] }) {
  const id = doc(collection(db, 'peeks')).id
  const backPath = `peeks/${uid}/${id}/back.${ext(d.back)}`
  const frontPath = `peeks/${uid}/${id}/front.${ext(d.front)}`
  const meta = (b: Blob) => ({ contentType: b.type, cacheControl: 'private, max-age=31536000' })
  try {
    await Promise.all([uploadBytes(ref(storage, backPath), d.back, meta(d.back)), uploadBytes(ref(storage, frontPath), d.front, meta(d.front))])
    await setDoc(doc(db, 'peeks', id), { authorId: uid, backPath, frontPath, ...p, visibleTo: [uid], createdAt: serverTimestamp() })
  } catch (err) {
    // Don't leave unreadable photos behind; best effort, the retry uses a new id anyway.
    await Promise.allSettled([deleteObject(ref(storage, backPath)), deleteObject(ref(storage, frontPath))])
    throw err
  }
  return id
}

export const PAGE = 15
export type Cursor = QueryDocumentSnapshot | null

/**
 * One page of Peeks I can see, newest first. `mine` = only my own (memories).
 * The visibleTo filter is required: the rules only allow queries that can't return someone else's Peek.
 */
export async function peekPage(me: string, after: Cursor, mine = false, n = PAGE): Promise<{ peeks: Peek[]; next: Cursor }> {
  const q = query(
    collection(db, 'peeks'),
    where('visibleTo', 'array-contains', me),
    ...(mine ? [where('authorId', '==', me)] : []),
    orderBy('createdAt', 'desc'),
    ...(after ? [startAfter(after)] : []),
    limit(n),
  )
  const s = await getDocs(q)
  return { peeks: s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Peek, 'id'>) })), next: s.docs.length === n ? s.docs[s.docs.length - 1] : null }
}

// Download URLs never change for a path, so fetch each once per session.
const urls = new Map<string, Promise<string>>()
export function photoURL(path: string) {
  let u = urls.get(path)
  if (!u) {
    u = getDownloadURL(ref(storage, path))
    u.catch(() => urls.delete(path))
    urls.set(path, u)
  }
  return u
}

/** Heart count and whether I've hearted. shortcut: 2 reads per card; denormalise a count in a Function if feeds get long. */
export async function reactions(peekId: string, me: string) {
  const [c, mine] = await Promise.all([
    getCountFromServer(collection(db, 'peeks', peekId, 'reactions')),
    getDoc(doc(db, 'peeks', peekId, 'reactions', me)),
  ])
  return { count: c.data().count, mine: mine.exists() }
}

export const react = (peekId: string, me: string, on: boolean) =>
  on ? setDoc(doc(db, 'peeks', peekId, 'reactions', me), { createdAt: serverTimestamp() }) : deleteDoc(doc(db, 'peeks', peekId, 'reactions', me))
