import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { setGlobalOptions } from 'firebase-functions/v2'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'

initializeApp()
// Must match the Firestore database location (create the database in asia-south1 / Mumbai).
setGlobalOptions({ region: 'asia-south1', maxInstances: 3 })
const db = getFirestore()

/**
 * Who can see a Peek is decided here, from the author's real friends list. Rules can't check every uid
 * in a client-written list, so the client may only create a Peek visible to itself.
 * Phase f adds push notifications and streaks to this same trigger.
 */
export const onPeekCreated = onDocumentCreated('peeks/{peekId}', async (event) => {
  const peek = event.data?.data()
  if (!peek) return
  const friends = db.collection(`users/${peek.authorId}/friends`)
  const snap = await (peek.audience === 'close' ? friends.where('close', '==', true) : friends).get()
  await event.data!.ref.update({ visibleTo: [peek.authorId, ...snap.docs.map((d) => d.id)] })
})
