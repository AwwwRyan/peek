import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { deleteObject, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../lib/firebase'
import type { Draft } from '../lib/draft'

export const MOODS = ['cozy', 'hyped', 'sleepy', 'focused', 'chill', 'meh'] as const
export type Mood = (typeof MOODS)[number]

const ext = (b: Blob) => (b.type === 'image/webp' ? 'webp' : 'jpg')

/** Photos first, then the doc, so a Peek never appears without its images. Each attempt uses a fresh id. */
export async function sendPeek(uid: string, d: Draft, p: { caption: string; mood: Mood; area: string | null; audience: 'all' | 'close' }) {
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
