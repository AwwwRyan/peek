/**
 * Who can see a new Peek. `friendIds` is the author's real friends list (from the server), so a client can
 * never make a Peek visible to a non-friend: for "some", only chosen people who really are friends count.
 */
export function viewersOf(friendIds: string[], peek: { audience?: string; recipients?: unknown }) {
  if (peek.audience !== 'some') return friendIds
  const chosen = new Set(Array.isArray(peek.recipients) ? peek.recipients : [])
  return friendIds.filter((id) => chosen.has(id))
}
