import { useEffect, useState } from 'react'
import { profileOf } from './friends'
import type { Card } from './users'

/** Resolves public cards for a list of uids (cached briefly in profileOf). Missing key = still loading. */
export function useProfiles(uids: string[], nonce = 0) {
  const [map, setMap] = useState<Record<string, Card | null>>({})
  const key = uids.join(',')
  useEffect(() => {
    let live = true
    Promise.all(uids.map(async (u) => [u, await profileOf(u)] as const)).then((pairs) => live && setMap(Object.fromEntries(pairs)))
    return () => {
      live = false
    }
  }, [key, nonce])
  return map
}
