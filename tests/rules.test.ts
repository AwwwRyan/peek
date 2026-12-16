import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getCountFromServer, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore'
import { ref, uploadBytes } from 'firebase/storage'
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
    await assertSucceeds(getDoc(doc(as('u1'), `users/${FOUNDER}`))) // u1 → founder request
    await assertSucceeds(getDoc(doc(as(FOUNDER), 'users/u1'))) // founder ← u1 request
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
  it('owner can upload own avatar', () => assertSucceeds(uploadBytes(ref(st('u1'), 'avatars/u1.webp'), img(), { contentType: 'image/webp' })))
  it('cannot upload someone else’s', () => assertFails(uploadBytes(ref(st('u1'), 'avatars/u2.webp'), img(), { contentType: 'image/webp' })))
  it('images only', () => assertFails(uploadBytes(ref(st('u1'), 'avatars/u1.webp'), img(), { contentType: 'text/html' })))
  it('under 2MB', () => assertFails(uploadBytes(ref(st('u1'), 'avatars/u1.webp'), img(2 * 1024 * 1024 + 1), { contentType: 'image/webp' })))
})
