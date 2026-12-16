import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, where, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore'
import { deleteObject, getMetadata, ref, uploadBytes } from 'firebase/storage'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment
const A = 'a0' // an existing member, @aryan
const settings = { notifyPosts: true, notifyRequests: true, notifyReactions: true, locationDefault: false }
const card = (username: string, extra: object = {}) => ({ displayName: 'Riya', username, bio: '', photoURL: null, createdAt: serverTimestamp(), ...extra })
const priv = (extra: object = {}) => ({ city: null, settings, stats: { peeks: 0, streak: 0, lastPeekDate: null }, createdAt: serverTimestamp(), ...extra })
const as = (uid: string, email = `${uid}@x.com`) => env.authenticatedContext(uid, { email, email_verified: true }).firestore() as unknown as Firestore

/** The profile-setup batch, as the app sends it. */
function onboard(db: Firestore, uid: string, username: string, x: { card?: object; priv?: object } = {}) {
  const b = writeBatch(db)
  b.set(doc(db, 'usernames', username), { uid })
  b.set(doc(db, 'profiles', uid), card(username, x.card))
  b.set(doc(db, 'users', uid), priv(x.priv))
  return b.commit()
}
const member = (uid: string, username: string) =>
  env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), `usernames/${username}`), { uid })
    await setDoc(doc(c.firestore(), `profiles/${uid}`), { ...card(username), createdAt: new Date() })
    await setDoc(doc(c.firestore(), `users/${uid}`), { ...priv(), createdAt: new Date() })
  })
const request = (db: Firestore, from: string, to: string, extra: object = {}) =>
  setDoc(doc(db, `friendRequests/${from}_${to}`), { from, to, status: 'pending', createdAt: serverTimestamp(), ...extra })

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-peek',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
    storage: { rules: readFileSync('storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
  })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await member(A, 'aryan')
})

describe('profile setup', () => {
  it('anyone signed in can set up a profile, no invite needed', () => assertSucceeds(onboard(as('u1'), 'u1', 'riya')))
  it('email must be verified (Google and email link always are)', () =>
    assertFails(onboard(env.authenticatedContext('u1', { email: 'u1@x.com', email_verified: false }).firestore() as unknown as Firestore, 'u1', 'riya')))
  it('needs all three: username, public card and private doc', async () => {
    const db = as('u1')
    const b = writeBatch(db)
    b.set(doc(db, 'usernames', 'riya'), { uid: 'u1' })
    b.set(doc(db, 'profiles/u1'), card('riya'))
    await assertFails(b.commit()) // no private doc
    const b2 = writeBatch(db)
    b2.set(doc(db, 'profiles/u1'), card('riya'))
    b2.set(doc(db, 'users/u1'), priv())
    await assertFails(b2.commit()) // username not claimed
  })
  it('cannot take a used username', () => assertFails(onboard(as('u1'), 'u1', 'aryan')))
  it('rejects bad usernames', async () => {
    await assertFails(onboard(as('u1'), 'u1', 'Riya'))
    await assertFails(onboard(as('u1'), 'u1', 'ri'))
    await assertFails(onboard(as('u1'), 'u1', 'a'.repeat(21)))
  })
  it('cannot fake stats or add fields', async () => {
    await assertFails(onboard(as('u1'), 'u1', 'riya', { priv: { stats: { peeks: 99, streak: 99, lastPeekDate: null } } }))
    await assertFails(onboard(as('u1'), 'u1', 'riya', { priv: { isAdmin: true } }))
    await assertFails(onboard(as('u1'), 'u1', 'riya', { card: { city: 'Mumbai' } })) // the public card holds the 4 public fields only
  })
  it('cannot create a profile for someone else', () => assertFails(onboard(as('u1'), 'u2', 'riya')))
  it('cannot claim a username for someone else', () => assertFails(setDoc(doc(as('u1'), 'usernames', 'zed'), { uid: 'u2' })))
})

describe('profiles', () => {
  beforeEach(() => onboard(as('u1'), 'u1', 'riya'))
  it('owner can edit name/bio and settings', async () => {
    await assertSucceeds(updateDoc(doc(as('u1'), 'profiles/u1'), { bio: 'hi', displayName: 'Riya S' }))
    await assertSucceeds(updateDoc(doc(as('u1'), 'users/u1'), { 'settings.locationDefault': true, city: 'Pune' }))
  })
  it('owner cannot change username or stats', async () => {
    await assertFails(updateDoc(doc(as('u1'), 'profiles/u1'), { username: 'other' }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { 'stats.streak': 50 }))
  })
  it('cannot edit someone else', async () => {
    await assertFails(updateDoc(doc(as('u1'), `profiles/${A}`), { bio: 'pwned' }))
    await assertFails(updateDoc(doc(as('u1'), `users/${A}`), { city: 'x' }))
  })
  it('members read any public card; signed-in non-members only their own', async () => {
    await assertSucceeds(getDoc(doc(as('u1'), `profiles/${A}`)))
    await assertFails(getDoc(doc(as('stranger'), `profiles/${A}`)))
    await assertSucceeds(getDoc(doc(as('stranger'), 'profiles/stranger')))
  })
  it('city, settings and stats are private, even from friends', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), `users/u1/friends/${A}`), { since: new Date() })
      await setDoc(doc(c.firestore(), `users/${A}/friends/u1`), { since: new Date() })
    })
    await assertSucceeds(getDoc(doc(as('u1'), 'users/u1')))
    await assertFails(getDoc(doc(as('u1'), `users/${A}`)))
    await assertFails(getDocs(query(collection(as('u1'), 'users'), limit(5))))
  })
  it('"new on Peek" and username prefix search: members only, small pages only', async () => {
    const recent = (db: Firestore, n: number) => getDocs(query(collection(db, 'profiles'), orderBy('createdAt', 'desc'), limit(n)))
    const prefix = (db: Firestore, p: string) => getDocs(query(collection(db, 'profiles'), where('username', '>=', p), where('username', '<', p + '\uf8ff'), orderBy('username'), limit(10)))
    await assertSucceeds(recent(as('u1'), 11))
    await assertFails(recent(as('u1'), 21))
    await assertFails(getDocs(collection(as('u1'), 'profiles'))) // no limit: no dumping everyone
    await assertFails(recent(as('stranger'), 11))
    const r = await assertSucceeds(prefix(as('u1'), 'ar'))
    if (r.docs.map((d) => d.id).join() !== A) throw new Error('prefix search should find @aryan only')
  })
  it('photoURL must be this project’s own avatar file', async () => {
    const base = 'https://firebasestorage.googleapis.com/v0/b/peek-b0d6c.firebasestorage.app/o/avatars%2F'
    await assertSucceeds(updateDoc(doc(as('u1'), 'profiles/u1'), { photoURL: `${base}u1.webp?alt=media&token=abc&v=1` }))
    await assertSucceeds(updateDoc(doc(as('u1'), 'profiles/u1'), { photoURL: null }))
    await assertFails(updateDoc(doc(as('u1'), 'profiles/u1'), { photoURL: 'https://evil.example/pixel.gif' }))
    await assertFails(updateDoc(doc(as('u1'), 'profiles/u1'), { photoURL: `${base}u1.webp?alt=media&token=abc&x=https://evil.example` }))
    await assertFails(updateDoc(doc(as('u1'), 'profiles/u1'), { photoURL: `${base}u2.webp?alt=media` }))
    await assertFails(updateDoc(doc(as('u1'), 'profiles/u1'), { photoURL: 'https://firebasestorage.googleapis.com/v0/b/evil-bucket/o/avatars%2Fu1.webp?alt=media' }))
  })
  it('signed-out users can read nothing', () => assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'usernames/aryan'))))
  it('friends list is owner-only', async () => {
    await assertSucceeds(getCountFromServer(collection(as('u1'), 'users/u1/friends')))
    await assertFails(getCountFromServer(collection(as('u1'), `users/${A}/friends`)))
    await assertFails(getDoc(doc(as('u1'), `users/${A}/friends/u1`)))
  })
})

describe('push tokens', () => {
  const T = 'fcm:token-abc_123'
  it('owner saves, refreshes and removes their own device token', async () => {
    await assertSucceeds(setDoc(doc(as('u1'), `users/u1/tokens/${T}`), { updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('u1'), `users/u1/tokens/${T}`), { updatedAt: serverTimestamp() }))
    await assertSucceeds(getDocs(collection(as('u1'), 'users/u1/tokens')))
    await assertSucceeds(deleteDoc(doc(as('u1'), `users/u1/tokens/${T}`)))
  })
  it('nobody else can read, add or remove them; no extra fields', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), `users/u1/tokens/${T}`), { updatedAt: new Date() }))
    await assertFails(getDocs(collection(as(A), 'users/u1/tokens')))
    await assertFails(setDoc(doc(as(A), 'users/u1/tokens/evil'), { updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(doc(as(A), `users/u1/tokens/${T}`)))
    await assertFails(setDoc(doc(as('u1'), 'users/u1/tokens/x'), { updatedAt: serverTimestamp(), uid: 'u1' }))
  })
  it('push log is server-only', () => assertFails(getDoc(doc(as(A), 'pushLog/req_a_b'))))
})

describe('storage: avatars', () => {
  const img = (n = 10) => new Uint8Array(n)
  const st = (uid: string) => env.authenticatedContext(uid).storage()
  it('only the owner can read an avatar file directly', async () => {
    await env.withSecurityRulesDisabled((c) => uploadBytes(ref(c.storage(), 'avatars/u1.webp'), img(), { contentType: 'image/webp' }).then(() => undefined))
    await assertSucceeds(getMetadata(ref(st('u1'), 'avatars/u1.webp')))
    await assertFails(getMetadata(ref(st('u2'), 'avatars/u1.webp')))
  })
  it('owner can upload own avatar', () => assertSucceeds(uploadBytes(ref(st('u1'), 'avatars/u1.webp'), img(), { contentType: 'image/webp' })))
  it('cannot upload someone else’s', () => assertFails(uploadBytes(ref(st('u1'), 'avatars/u2.webp'), img(), { contentType: 'image/webp' })))
  it('images only', () => assertFails(uploadBytes(ref(st('u1'), 'avatars/u1.webp'), img(), { contentType: 'text/html' })))
  it('under 2MB', () => assertFails(uploadBytes(ref(st('u1'), 'avatars/u1.webp'), img(2 * 1024 * 1024 + 1), { contentType: 'image/webp' })))
})

describe('friends', () => {
  const befriend = (a: string, b: string) =>
    env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore()
      await setDoc(doc(db, `users/${a}/friends/${b}`), { since: new Date() })
      await setDoc(doc(db, `users/${b}/friends/${a}`), { since: new Date() })
    })
  const acceptBatch = (db: Firestore, me: string, from: string) => {
    const b = writeBatch(db)
    b.set(doc(db, `users/${me}/friends/${from}`), { since: serverTimestamp() })
    b.set(doc(db, `users/${from}/friends/${me}`), { since: serverTimestamp() })
    b.delete(doc(db, `friendRequests/${from}_${me}`))
    return b.commit()
  }

  // Members u1, u2, u3; u1 has asked A.
  beforeEach(async () => {
    await member('u1', 'riya')
    await member('u2', 'kabir')
    await member('u3', 'meera')
    await request(as('u1'), 'u1', A)
  })

  it('any member can ask any other member', () => assertSucceeds(request(as('u2'), 'u2', 'u3')))
  it('requests: only from yourself, only to members, only pending, no extra fields', async () => {
    await assertFails(request(as('u2'), 'u3', A))
    await assertFails(request(as('u2'), 'u2', 'ghost'))
    await assertFails(setDoc(doc(as('u2'), 'friendRequests/u2_u3'), { from: 'u2', to: 'u3', status: 'accepted', createdAt: serverTimestamp() }))
    await assertFails(request(as('u2'), 'u2', 'u3', { via: A }))
  })
  it('someone without a profile cannot send requests', () => assertFails(request(as('stranger'), 'stranger', A)))
  it('recipient accepts: both entries + request removed in one batch', () => assertSucceeds(acceptBatch(as(A), A, 'u1')))
  it('sender cannot accept their own request', () => assertFails(acceptBatch(as('u1'), 'u1', A)))
  it('accept must consume the request and write both sides', async () => {
    const db = as(A)
    const b = writeBatch(db)
    b.set(doc(db, `users/${A}/friends/u1`), { since: serverTimestamp() })
    b.set(doc(db, `users/u1/friends/${A}`), { since: serverTimestamp() })
    await assertFails(b.commit()) // request not deleted
    const b2 = writeBatch(db)
    b2.set(doc(db, `users/${A}/friends/u1`), { since: serverTimestamp() })
    b2.delete(doc(db, `friendRequests/u1_${A}`))
    await assertFails(b2.commit()) // only one side
  })
  it('cannot befriend someone without a request', async () => {
    const db = as('u2')
    const b = writeBatch(db)
    b.set(doc(db, 'users/u2/friends/u3'), { since: serverTimestamp() })
    b.set(doc(db, 'users/u3/friends/u2'), { since: serverTimestamp() })
    await assertFails(b.commit())
  })
  it('no request to an existing friend, to yourself, or back to someone who asked you', async () => {
    await befriend('u2', 'u3')
    await assertFails(request(as('u2'), 'u2', 'u3'))
    await assertFails(request(as('u2'), 'u2', 'u2'))
    await assertFails(request(as(A), A, 'u1')) // u1 already asked A: accept instead
  })
  it('decline removes the request, and the sender may ask again', async () => {
    await assertFails(deleteDoc(doc(as('u2'), `friendRequests/u1_${A}`))) // not yours
    await assertFails(updateDoc(doc(as(A), `friendRequests/u1_${A}`), { status: 'declined' })) // no status games
    await assertSucceeds(deleteDoc(doc(as(A), `friendRequests/u1_${A}`)))
    await assertSucceeds(request(as('u1'), 'u1', A))
    await assertFails(request(as('u1'), 'u1', A)) // but only one waiting at a time
  })
  it('sender can cancel while pending', () => assertSucceeds(deleteDoc(doc(as('u1'), `friendRequests/u1_${A}`))))
  it('incoming and sent-request queries are yours only', async () => {
    await assertSucceeds(getDocs(query(collection(as(A), 'friendRequests'), where('to', '==', A), where('status', '==', 'pending'))))
    await assertSucceeds(getDocs(query(collection(as('u1'), 'friendRequests'), where('from', '==', 'u1'))))
    await assertFails(getDocs(query(collection(as('u2'), 'friendRequests'), where('to', '==', A))))
    await assertFails(getDocs(query(collection(as('u2'), 'friendRequests'), where('from', '==', 'u1'))))
  })
})

describe('peeks', () => {
  const peek = (author: string, id: string, extra: object = {}) => ({
    authorId: author, backPath: `peeks/${author}/${id}/back.webp`, frontPath: `peeks/${author}/${id}/front.webp`,
    caption: 'first chai', mood: 'cozy', area: 'Bandra', audience: 'all', recipients: [], visibleTo: [author], createdAt: serverTimestamp(), ...extra,
  })
  const post = (uid: string, id: string, extra: object = {}) => setDoc(doc(as(uid), `peeks/${id}`), peek(uid, id, extra))

  it('author can post a valid Peek visible only to themselves', () => assertSucceeds(post('u1', 'p1')))
  it('client cannot choose who sees it', () => assertFails(post('u1', 'p1', { visibleTo: ['u1', 'stranger'] })))
  it('cannot post as someone else or point at their photos', async () => {
    await assertFails(setDoc(doc(as('u1'), 'peeks/p1'), peek('u2', 'p1', { visibleTo: ['u1'] })))
    await assertFails(post('u1', 'p1', { backPath: 'peeks/u2/p1/back.webp' }))
    await assertFails(post('u1', 'p1', { frontPath: 'peeks/u1/other/front.webp' }))
  })
  it('validates caption, mood, area and audience', async () => {
    await assertFails(post('u1', 'p1', { caption: 'x'.repeat(201) }))
    await assertSucceeds(post('u1', 'p2', { caption: 'x'.repeat(200) }))
    await assertFails(post('u1', 'p3', { mood: 'angry' }))
    await assertFails(post('u1', 'p4', { area: { lat: 19.05, lng: 72.83 } })) // never coordinates
    await assertFails(post('u1', 'p5', { area: 'x'.repeat(41) }))
    await assertSucceeds(post('u1', 'p6', { area: null }))
    await assertFails(post('u1', 'p7', { audience: 'everyone' }))
    await assertFails(post('u1', 'p9', { audience: 'close' })) // no close friends
    await assertSucceeds(post('u1', 'p10', { audience: 'some', recipients: ['u2'] }))
    await assertFails(post('u1', 'p11', { audience: 'some', recipients: [] })) // choose someone
    await assertFails(post('u1', 'p12', { audience: 'all', recipients: ['u2'] })) // all means no list
    await assertFails(post('u1', 'p13', { audience: 'some', recipients: Array.from({ length: 101 }, (_, i) => 'x' + i) }))
    await assertFails(post('u1', 'p8', { lat: 19.05 }))
  })
  it('no edits or deletes from clients', async () => {
    await post('u1', 'p1')
    await assertFails(updateDoc(doc(as('u1'), 'peeks/p1'), { caption: 'edited' }))
    await assertFails(updateDoc(doc(as('u1'), 'peeks/p1'), { visibleTo: ['u1', 'u2'] }))
    await assertFails(deleteDoc(doc(as('u1'), 'peeks/p1')))
  })
  it('only people in visibleTo can read it', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'peeks/p1'), { ...peek('u1', 'p1'), visibleTo: ['u1', 'u2'], createdAt: new Date() }))
    await assertSucceeds(getDoc(doc(as('u2'), 'peeks/p1')))
    await assertFails(getDoc(doc(as('u3'), 'peeks/p1')))
    await assertSucceeds(getDocs(query(collection(as('u2'), 'peeks'), where('visibleTo', 'array-contains', 'u2'))))
    await assertFails(getDocs(query(collection(as('u3'), 'peeks'), where('authorId', '==', 'u1'))))
  })
  it('memories query: my own Peeks, still filtered by visibleTo', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'peeks/p1'), { ...peek('u1', 'p1'), createdAt: new Date() }))
    await assertSucceeds(getDocs(query(collection(as('u1'), 'peeks'), where('visibleTo', 'array-contains', 'u1'), where('authorId', '==', 'u1'))))
  })
  it('hearts: one per viewer, own only, removable', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'peeks/p1'), { ...peek('u1', 'p1'), visibleTo: ['u1', 'u2'], createdAt: new Date() }))
    const heart = (uid: string, as_ = uid, extra: object = {}) => setDoc(doc(as(as_), `peeks/p1/reactions/${uid}`), { createdAt: serverTimestamp(), ...extra })
    await assertSucceeds(heart('u2'))
    await assertFails(heart('u3')) // can't see the Peek
    await assertFails(heart('u1', 'u2')) // not as someone else
    await assertFails(heart('u1', 'u1', { emoji: 'x' })) // no extra fields
    await assertFails(updateDoc(doc(as('u2'), 'peeks/p1/reactions/u2'), { createdAt: serverTimestamp() })) // no edits
    await assertSucceeds(getCountFromServer(collection(as('u1'), 'peeks/p1/reactions')))
    await assertFails(getCountFromServer(collection(as('u3'), 'peeks/p1/reactions')))
    await assertFails(deleteDoc(doc(as('u1'), 'peeks/p1/reactions/u2')))
    await assertSucceeds(deleteDoc(doc(as('u2'), 'peeks/p1/reactions/u2')))
  })
})

describe('storage: peek photos', () => {
  const img = (n = 10) => new Uint8Array(n)
  const st = (uid: string) => env.authenticatedContext(uid).storage()
  const up = (uid: string, path: string, type = 'image/webp', n = 10) => uploadBytes(ref(st(uid), path), img(n), { contentType: type })

  it('author uploads back and front under their own folder', async () => {
    await assertSucceeds(up('u1', 'peeks/u1/p1/back.webp'))
    await assertSucceeds(up('u1', 'peeks/u1/p1/front.jpg', 'image/jpeg'))
  })
  it('rejects other folders, other names, non-images, big files and overwrites', async () => {
    await assertFails(up('u1', 'peeks/u2/p1/back.webp'))
    await assertFails(up('u1', 'peeks/u1/p1/evil.webp'))
    await assertFails(up('u1', 'peeks/u1/p1/back.webp', 'image/svg+xml'))
    await assertFails(up('u1', 'peeks/u1/p1/back.webp', 'image/webp', 2 * 1024 * 1024 + 1))
    await up('u1', 'peeks/u1/p2/back.webp')
    await assertFails(up('u1', 'peeks/u1/p2/back.webp'))
  })
  it('read follows the Peek’s visibleTo (cross-service check)', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'peeks/p1'), { authorId: 'u1', visibleTo: ['u1', 'u2'] })
      await uploadBytes(ref(c.storage(), 'peeks/u1/p1/back.webp'), img(), { contentType: 'image/webp' })
    })
    await assertSucceeds(getMetadata(ref(st('u2'), 'peeks/u1/p1/back.webp')))
    await assertFails(getMetadata(ref(st('u3'), 'peeks/u1/p1/back.webp')))
  })
  it('photo uploaded under someone else’s Peek id is not readable through that Peek', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'peeks/p1'), { authorId: 'u1', visibleTo: ['u1', 'u2'] })
      await uploadBytes(ref(c.storage(), 'peeks/u3/p1/back.webp'), img(), { contentType: 'image/webp' })
    })
    await assertFails(getMetadata(ref(st('u2'), 'peeks/u3/p1/back.webp')))
  })
  it('author can delete photos of a failed send, never of a sent Peek or someone else’s', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await uploadBytes(ref(c.storage(), 'peeks/u1/orphan/back.webp'), img(), { contentType: 'image/webp' })
      await uploadBytes(ref(c.storage(), 'peeks/u1/sent/back.webp'), img(), { contentType: 'image/webp' })
      await setDoc(doc(c.firestore(), 'peeks/sent'), { authorId: 'u1', visibleTo: ['u1'] })
    })
    await assertFails(deleteObject(ref(st('u2'), 'peeks/u1/orphan/back.webp')))
    await assertSucceeds(deleteObject(ref(st('u1'), 'peeks/u1/orphan/back.webp')))
    await assertFails(deleteObject(ref(st('u1'), 'peeks/u1/sent/back.webp')))
  })
})
