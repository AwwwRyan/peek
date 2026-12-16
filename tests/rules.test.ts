import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, query, where, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore'
import { deleteObject, getMetadata, ref, uploadBytes } from 'firebase/storage'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment
const FOUNDER = 'founder'
const settings = { notifyPosts: true, notifyRequests: true, notifyReactions: true, closeOnly: false, locationDefault: false, requestsFrom: 'link' }
const profile = (username: string, invitedBy: string | null, extra: object = {}) => ({
  displayName: 'Riya', username, bio: '', photoURL: null, city: null, settings,
  stats: { peeks: 0, streak: 0, lastPeekDate: null }, invitedBy, createdAt: serverTimestamp(), ...extra,
})
const as = (uid: string, email = `${uid}@x.com`) => env.authenticatedContext(uid, { email, email_verified: true }).firestore() as unknown as Firestore

/** The onboarding batch, as the app sends it. */
function onboard(db: Firestore, uid: string, username: string, inviter: string | null, extra: object = {}) {
  const b = writeBatch(db)
  b.set(doc(db, 'usernames', username), { uid })
  b.set(doc(db, 'users', uid), profile(username, inviter, extra))
  if (inviter) b.set(doc(db, 'friendRequests', `${uid}_${inviter}`), { from: uid, to: inviter, status: 'pending', createdAt: serverTimestamp() })
  return b.commit()
}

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
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'config/app'), { founderEmails: ['founder@x.com'] })
    await setDoc(doc(db, 'usernames/aryan'), { uid: FOUNDER })
    await setDoc(doc(db, 'users', FOUNDER), { ...profile('aryan', null), createdAt: new Date() })
  })
})

describe('onboarding', () => {
  it('founder can join without an invite', async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'config/app'), { founderEmails: ['founder@x.com'] }))
    await assertSucceeds(onboard(as(FOUNDER), FOUNDER, 'aryan', null))
  })
  it('non-founder cannot join without an invite', () => assertFails(onboard(as('u1'), 'u1', 'riya', null)))
  it('founder email must be verified', () =>
    assertFails(onboard(env.authenticatedContext('f2', { email: 'founder@x.com', email_verified: false }).firestore() as unknown as Firestore, 'f2', 'f2', null)))
  it('invited user can join with request to inviter', () => assertSucceeds(onboard(as('u1'), 'u1', 'riya', FOUNDER)))
  it('cannot claim an invite from a non-member', () => assertFails(onboard(as('u1'), 'u1', 'riya', 'ghost')))
  it('cannot skip the friend request', async () => {
    const db = as('u1')
    const b = writeBatch(db)
    b.set(doc(db, 'usernames', 'riya'), { uid: 'u1' })
    b.set(doc(db, 'users', 'u1'), profile('riya', FOUNDER))
    await assertFails(b.commit())
  })
  it('cannot take a used username', () => assertFails(onboard(as('u1'), 'u1', 'aryan', FOUNDER)))
  it('rejects bad usernames', async () => {
    await assertFails(onboard(as('u1'), 'u1', 'Riya', FOUNDER))
    await assertFails(onboard(as('u1'), 'u1', 'ri', FOUNDER))
    await assertFails(onboard(as('u1'), 'u1', 'a'.repeat(21), FOUNDER))
  })
  it('cannot fake stats or add fields', async () => {
    await assertFails(onboard(as('u1'), 'u1', 'riya', FOUNDER, { stats: { peeks: 99, streak: 99, lastPeekDate: null } }))
    await assertFails(onboard(as('u1'), 'u1', 'riya', FOUNDER, { isAdmin: true }))
  })
  it('cannot create a profile for someone else', () => assertFails(onboard(as('u1'), 'u2', 'riya', FOUNDER)))
  it('cannot claim a username for someone else', () => assertFails(setDoc(doc(as('u1'), 'usernames', 'zed'), { uid: 'u2' })))
})

describe('profiles', () => {
  beforeEach(() => onboard(as('u1'), 'u1', 'riya', FOUNDER))
  it('owner can edit name/bio/settings', () => assertSucceeds(updateDoc(doc(as('u1'), 'users/u1'), { bio: 'hi', 'settings.closeOnly': true })))
  it('owner cannot change username, stats or inviter', async () => {
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { username: 'other' }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { 'stats.streak': 50 }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { invitedBy: null }))
  })
  it('cannot edit someone else', () => assertFails(updateDoc(doc(as('u1'), `users/${FOUNDER}`), { bio: 'pwned' })))
  it('profiles readable by self, friends and request partners only', async () => {
    await onboard(as('u2'), 'u2', 'kabir', FOUNDER)
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), `users/u3/friends/u1`), { since: new Date(), close: false }))
    await assertFails(getDoc(doc(as('u1'), `users/${FOUNDER}`))) // sending a request unlocks nothing
    await assertSucceeds(getDoc(doc(as(FOUNDER), 'users/u1'))) // recipient of a pending request may look
    await assertSucceeds(getDoc(doc(as('u3'), 'users/u1'))) // friend
    await assertFails(getDoc(doc(as('u2'), 'users/u1'))) // fellow member, no link: the hole this closes
    await assertFails(getDoc(doc(as('stranger'), `users/${FOUNDER}`)))
    await assertSucceeds(getDoc(doc(as('stranger'), 'users/stranger')))
  })
  it('nobody can list all users', () => assertFails(getDocs(collection(as('u1'), 'users'))))
  it('photoURL must be this project’s own avatar file', async () => {
    const base = 'https://firebasestorage.googleapis.com/v0/b/peek-b0d6c.firebasestorage.app/o/avatars%2F'
    await assertSucceeds(updateDoc(doc(as('u1'), 'users/u1'), { photoURL: `${base}u1.webp?alt=media&token=abc&v=1` }))
    await assertSucceeds(updateDoc(doc(as('u1'), 'users/u1'), { photoURL: null }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { photoURL: 'https://evil.example/pixel.gif' }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { photoURL: `${base}u1.webp?alt=media&token=abc&x=https://evil.example` }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { photoURL: `${base}u2.webp?alt=media` }))
    await assertFails(updateDoc(doc(as('u1'), 'users/u1'), { photoURL: 'https://firebasestorage.googleapis.com/v0/b/evil-bucket/o/avatars%2Fu1.webp?alt=media' }))
  })
  it('signed-out users can read nothing', () => assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'usernames/aryan'))))
  it('friends list is owner-only', async () => {
    await assertSucceeds(getCountFromServer(collection(as('u1'), 'users/u1/friends')))
    await assertFails(getCountFromServer(collection(as('u1'), `users/${FOUNDER}/friends`)))
  })
  it('config is private', () => assertFails(getDoc(doc(as(FOUNDER, 'founder@x.com'), 'config/app'))))
  it('friend requests: only from yourself, only to members', async () => {
    const db = as('u1')
    await assertFails(setDoc(doc(db, `friendRequests/u2_${FOUNDER}`), { from: 'u2', to: FOUNDER, status: 'pending', createdAt: serverTimestamp() }))
    await assertFails(setDoc(doc(db, 'friendRequests/u1_ghost'), { from: 'u1', to: 'ghost', status: 'pending', createdAt: serverTimestamp() }))
    await assertFails(setDoc(doc(db, `friendRequests/u1_${FOUNDER}`), { from: 'u1', to: FOUNDER, status: 'accepted', createdAt: serverTimestamp() }))
  })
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
  // founder ← u1 (invited, pending); u2 and u3 are members with no links yet.
  const befriend = (a: string, b: string) =>
    env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore()
      await setDoc(doc(db, `users/${a}/friends/${b}`), { since: new Date(), close: false })
      await setDoc(doc(db, `users/${b}/friends/${a}`), { since: new Date(), close: false })
    })
  const request = (db: Firestore, from: string, to: string, via?: string) =>
    setDoc(doc(db, `friendRequests/${from}_${to}`), { from, to, status: 'pending', createdAt: serverTimestamp(), ...(via ? { via } : {}) })
  const acceptBatch = (db: Firestore, me: string, from: string) => {
    const b = writeBatch(db)
    b.set(doc(db, `users/${me}/friends/${from}`), { since: serverTimestamp(), close: false })
    b.set(doc(db, `users/${from}/friends/${me}`), { since: serverTimestamp(), close: false })
    b.delete(doc(db, `friendRequests/${from}_${me}`))
    return b.commit()
  }
  const setRequestsFrom = (uid: string, v: string) =>
    env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), `users/${uid}`), { 'settings.requestsFrom': v }))

  beforeEach(async () => {
    await onboard(as('u1'), 'u1', 'riya', FOUNDER)
    await env.withSecurityRulesDisabled(async (c) => {
      for (const [uid, name] of [['u2', 'kabir'], ['u3', 'meera']]) await setDoc(doc(c.firestore(), `users/${uid}`), { ...profile(name, FOUNDER), createdAt: new Date() })
    })
  })

  it('recipient accepts: both entries + request removed in one batch', async () => {
    await assertSucceeds(acceptBatch(as(FOUNDER), FOUNDER, 'u1'))
    await assertSucceeds(getDoc(doc(as('u1'), `users/${FOUNDER}`))) // now friends
  })
  it('sender cannot accept their own request', () => assertFails(acceptBatch(as('u1'), 'u1', FOUNDER)))
  it('accept must consume the request and write both sides', async () => {
    const db = as(FOUNDER)
    const b = writeBatch(db)
    b.set(doc(db, `users/${FOUNDER}/friends/u1`), { since: serverTimestamp(), close: false })
    b.set(doc(db, `users/u1/friends/${FOUNDER}`), { since: serverTimestamp(), close: false })
    await assertFails(b.commit()) // request not deleted
    const b2 = writeBatch(db)
    b2.set(doc(db, `users/${FOUNDER}/friends/u1`), { since: serverTimestamp(), close: false })
    b2.delete(doc(db, `friendRequests/u1_${FOUNDER}`))
    await assertFails(b2.commit()) // only one side
  })
  it('cannot befriend someone without a request', async () => {
    const db = as('u2')
    const b = writeBatch(db)
    b.set(doc(db, 'users/u2/friends/u3'), { since: serverTimestamp(), close: false })
    b.set(doc(db, 'users/u3/friends/u2'), { since: serverTimestamp(), close: false })
    await assertFails(b.commit())
  })
  it("'link' setting: any member can request", () => assertSucceeds(request(as('u2'), 'u2', 'u3')))
  it('a named mutual friend is always verified, even when not needed', () => assertFails(request(as('u2'), 'u2', 'u3', FOUNDER)))
  it("'fof' setting: needs a real mutual friend", async () => {
    await setRequestsFrom('u3', 'fof')
    await assertFails(request(as('u2'), 'u2', 'u3'))
    await assertFails(request(as('u2'), 'u2', 'u3', FOUNDER)) // founder isn't friends with either yet
    await befriend(FOUNDER, 'u2')
    await befriend(FOUNDER, 'u3')
    await assertSucceeds(request(as('u2'), 'u2', 'u3', FOUNDER))
  })
  it('friends can check single entries of each other’s lists, not list them; strangers neither', async () => {
    await befriend('u2', 'u3')
    await assertSucceeds(getDoc(doc(as('u2'), 'users/u3/friends/u1')))
    await assertFails(getDocs(collection(as('u2'), 'users/u3/friends')))
    await assertFails(getDoc(doc(as('u1'), 'users/u3/friends/u2')))
  })
  it('no request to an existing friend, to yourself, or back to someone who asked you', async () => {
    await befriend('u2', 'u3')
    await assertFails(request(as('u2'), 'u2', 'u3'))
    await assertFails(request(as('u2'), 'u2', 'u2'))
    await assertFails(request(as(FOUNDER), FOUNDER, 'u1')) // u1 already asked founder
  })
  it('decline sticks: sender cannot resend or revive it', async () => {
    await assertFails(updateDoc(doc(as('u1'), `friendRequests/u1_${FOUNDER}`), { status: 'declined' })) // only the recipient
    await assertSucceeds(updateDoc(doc(as(FOUNDER), `friendRequests/u1_${FOUNDER}`), { status: 'declined' }))
    await assertFails(request(as('u1'), 'u1', FOUNDER))
    await assertFails(deleteDoc(doc(as('u1'), `friendRequests/u1_${FOUNDER}`)))
    await assertFails(updateDoc(doc(as(FOUNDER), `friendRequests/u1_${FOUNDER}`), { status: 'pending' }))
    await assertFails(getDoc(doc(as(FOUNDER), 'users/u1'))) // declined no longer unlocks the profile
    await assertSucceeds(request(as(FOUNDER), FOUNDER, 'u1')) // founder may still reach out later
  })
  it('onboarding cannot smuggle extra requests past a fof setting', async () => {
    await setRequestsFrom('u3', 'fof')
    const db = as('u9')
    const b = writeBatch(db)
    b.set(doc(db, 'usernames', 'newbie'), { uid: 'u9' })
    b.set(doc(db, 'users', 'u9'), profile('newbie', FOUNDER))
    b.set(doc(db, `friendRequests/u9_${FOUNDER}`), { from: 'u9', to: FOUNDER, status: 'pending', createdAt: serverTimestamp() })
    b.set(doc(db, 'friendRequests/u9_u3'), { from: 'u9', to: 'u3', status: 'pending', createdAt: serverTimestamp() })
    await assertFails(b.commit())
    await assertSucceeds(onboard(as('u9'), 'u9', 'newbie', FOUNDER)) // same thing without the extra request is fine
  })
  it('sender can cancel while pending', () => assertSucceeds(deleteDoc(doc(as('u1'), `friendRequests/u1_${FOUNDER}`))))
  it('incoming-requests query is yours only', async () => {
    await assertSucceeds(getDocs(query(collection(as(FOUNDER), 'friendRequests'), where('to', '==', FOUNDER), where('status', '==', 'pending'))))
    await assertFails(getDocs(query(collection(as('u2'), 'friendRequests'), where('to', '==', FOUNDER))))
  })
})

describe('peeks', () => {
  const peek = (author: string, id: string, extra: object = {}) => ({
    authorId: author, backPath: `peeks/${author}/${id}/back.webp`, frontPath: `peeks/${author}/${id}/front.webp`,
    caption: 'first chai', mood: 'cozy', area: 'Bandra', audience: 'all', visibleTo: [author], createdAt: serverTimestamp(), ...extra,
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
