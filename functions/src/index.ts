import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { setGlobalOptions } from 'firebase-functions/v2'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { logger } from 'firebase-functions'
import { dayIn, nextStreak } from './streak'

initializeApp()
// Must match the Firestore database location (create the database in asia-south1 / Mumbai).
setGlobalOptions({ region: 'asia-south1', maxInstances: 3 })
const db = getFirestore()

type Settings = { notifyPosts?: boolean; notifyRequests?: boolean; notifyReactions?: boolean; closeOnly?: boolean }
type Push = { title: string; body: string; url: string; tag: string }

const nameOf = async (uid: string) => ((await db.doc(`profiles/${uid}`).get()).get('displayName') as string | undefined) ?? 'Someone'
const settingsOf = async (uid: string) => ((await db.doc(`users/${uid}`).get()).get('settings') as Settings | undefined) ?? {}

/**
 * True at most once per `ms` for a key, so toggling a heart or re-sending a request can't spam someone.
 * Kept in pushLog/, which clients can't read or write.
 */
async function firstIn(key: string, ms: number) {
  const ref = db.doc(`pushLog/${key}`)
  return db.runTransaction(async (t) => {
    const last = (await t.get(ref)).get('at')?.toMillis() ?? 0
    if (Date.now() - last < ms) return false
    t.set(ref, { at: FieldValue.serverTimestamp() })
    return true
  })
}

/**
 * Sends to each user's newest devices, one send per user so one account's tokens (clients write their own)
 * can't push a batch past FCM's 500 limit or fail everyone else's. Deletes tokens FCM says are dead.
 */
async function pushTo(uids: string[], msg: Push) {
  const results = await Promise.allSettled(uids.map((u) => pushToUser(u, msg)))
  const failed = results.filter((r) => r.status === 'rejected')
  if (failed.length) logger.warn('push failed for some users', { failed: failed.length, reason: String((failed[0] as PromiseRejectedResult).reason) })
}

async function pushToUser(uid: string, msg: Push) {
  const refs = (await db.collection(`users/${uid}/tokens`).orderBy('updatedAt', 'desc').limit(10).get()).docs.map((d) => d.ref)
  if (!refs.length) return
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    // FCM isn't emulated: log what would be sent instead.
    logger.info('push (emulator, not sent)', { to: uid, devices: refs.length, ...msg })
    return
  }
  // Data-only: our service worker shows it, the same way on every browser.
  const res = await getMessaging().sendEachForMulticast({
    tokens: refs.map((r) => r.id),
    data: msg,
    webpush: { headers: { Urgency: 'high', TTL: String(24 * 3600) } },
  })
  const dead = res.responses.flatMap((r, i) =>
    r.error && ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(r.error.code) ? [refs[i]] : [],
  )
  await Promise.all(dead.map((r) => r.delete()))
  if (res.failureCount > dead.length) logger.warn('push failures', { uid, failures: res.failureCount, removed: dead.length })
}

/**
 * A new Peek: decide who sees it (from the author's real friends list), count it towards the author's
 * stats, and notify friends. Rules can't check every uid in a client-written list, so the client may only
 * create a Peek visible to itself. Triggers can fire twice, so `counted` makes the stats/notify part run once.
 */
export const onPeekCreated = onDocumentCreated('peeks/{peekId}', async (event) => {
  const snap = event.data
  const peek = snap?.data()
  if (!snap || !peek) return
  const author = peek.authorId as string
  const today = dayIn(peek.createdAt?.toDate?.() ?? new Date())

  const viewers = await db.runTransaction(async (t) => {
    const fresh = await t.get(snap.ref)
    if (fresh.get('counted')) return null
    const friends = db.collection(`users/${author}/friends`)
    const fs = await t.get(peek.audience === 'close' ? friends.where('close', '==', true) : friends)
    const userRef = db.doc(`users/${author}`)
    const stats = (await t.get(userRef)).get('stats') ?? { peeks: 0, streak: 0, lastPeekDate: null }
    const ids = fs.docs.map((d) => d.id)
    t.update(snap.ref, { visibleTo: [author, ...ids], counted: true })
    t.update(userRef, { stats: { peeks: (stats.peeks ?? 0) + 1, streak: nextStreak(stats.lastPeekDate, stats.streak ?? 0, today), lastPeekDate: today } })
    return ids
  })
  if (!viewers?.length) return

  // Respect each friend's settings: posts on/off, and "only close friends" (= they marked the author close).
  const wanted = (
    await Promise.all(
      viewers.map(async (v) => {
        const s = await settingsOf(v)
        if (s.notifyPosts === false) return null
        if (s.closeOnly && !(await db.doc(`users/${v}/friends/${author}`).get()).get('close')) return null
        return v
      }),
    )
  ).filter((v): v is string => !!v)
  if (!wanted.length) return
  const name = await nameOf(author)
  await pushTo(wanted, { title: `${name} just peeked`, body: peek.caption || 'See what they’re up to.', url: '/', tag: `peek-${event.params.peekId}` })
})

export const onFriendRequestCreated = onDocumentCreated('friendRequests/{id}', async (event) => {
  const r = event.data?.data()
  if (!r) return
  if ((await settingsOf(r.to)).notifyRequests === false) return
  if (!(await firstIn(`req_${r.from}_${r.to}`, 6 * 3600_000))) return
  const name = await nameOf(r.from)
  await pushTo([r.to], { title: `${name} wants to be friends`, body: 'Open Peek to accept or decline.', url: '/friends', tag: `req-${r.from}` })
})

export const onReactionCreated = onDocumentCreated('peeks/{peekId}/reactions/{uid}', async (event) => {
  const { peekId, uid } = event.params
  const author = (await db.doc(`peeks/${peekId}`).get()).get('authorId') as string | undefined
  if (!author || author === uid) return
  if ((await settingsOf(author)).notifyReactions === false) return
  if (!(await firstIn(`heart_${peekId}_${uid}`, 6 * 3600_000))) return
  const name = await nameOf(uid)
  await pushTo([author], { title: `${name} hearted your Peek`, body: 'Tap to see it.', url: '/?tab=memories', tag: `heart-${peekId}` })
})
