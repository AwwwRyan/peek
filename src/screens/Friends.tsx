import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from '../app/session'
import Avatar from '../components/Avatar'
import PullToRefresh from '../components/PullToRefresh'
import Skeleton, { RowSkeleton } from '../components/Skeleton'
import { accept, clearProfileCache, decline, profileOf, sendRequest, watchFriends, watchIncoming, watchOutgoing, type Friend, type FriendRequest, type Relation } from '../data/friends'
import { recentMembers, searchUsernames, type Card, type Person } from '../data/users'

const smallBtn: React.CSSProperties = { height: 44, padding: '0 14px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#1A1A1A', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, flexShrink: 0 }

/** Resolves public cards for a list of uids (cached briefly in profileOf). Missing key = still loading. */
function useProfiles(uids: string[], nonce: number) {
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

const nameSkeleton = (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
    <Skeleton w="45%" h={14} />
    <Skeleton w="30%" h={11} />
  </div>
)

const resultButton: Record<Relation, string> = { none: 'Add', received: 'Accept', sent: 'Requested', friend: 'Friends', self: 'That’s you' }

export default function Friends() {
  const { user } = useSession()
  const me = user!.uid
  // null = not loaded yet (shows skeletons); live lists update by themselves.
  const [friends, setFriends] = useState<Friend[] | null>(null)
  const [requests, setRequests] = useState<FriendRequest[] | null>(null)
  const [outgoing, setOutgoing] = useState<string[]>([])
  const [listError, setListError] = useState(false)
  const [recent, setRecent] = useState<Person[] | null | 'error'>(null)
  const [nonce, setNonce] = useState(0) // bumped by pull-to-refresh to re-read cards and re-run search
  const [busy, setBusy] = useState<string | null>(null)
  const [status, setStatus] = useState('')

  // A failed listener is dead for good; bumping listenKey (on refresh) starts fresh ones.
  const [listenKey, setListenKey] = useState(0)
  useEffect(() => watchFriends(me, setFriends, () => setListError(true)), [me, listenKey])
  useEffect(() => watchIncoming(me, setRequests, () => setListError(true)), [me, listenKey])
  useEffect(() => watchOutgoing(me, setOutgoing), [me])
  // Fetched per visit, not live: it's a "who's new" list, not a feed. A failed refresh keeps the old list.
  const loadRecent = useCallback(async (keepOnError: boolean) => {
    try {
      const r = await recentMembers(11)
      setRecent(r.filter((x) => x.uid !== me).slice(0, 10))
    } catch {
      setRecent((old) => (keepOnError && Array.isArray(old) ? old : 'error'))
      throw new Error('recent')
    }
  }, [me])
  useEffect(() => {
    loadRecent(false).catch(() => {})
  }, [loadRecent])

  const refresh = async () => {
    clearProfileCache()
    setNonce((n) => n + 1)
    setStatus('')
    if (listError) {
      setListError(false)
      setListenKey((k) => k + 1)
    }
    await loadRecent(true).catch(() => setStatus('Couldn’t refresh. Check your connection and pull to try again.'))
  }

  const uids = useMemo(() => [...new Set([...(friends ?? []).map((f) => f.uid), ...(requests ?? []).map((r) => r.from)])], [friends, requests])
  const profiles = useProfiles(uids, nonce)

  const relation = (uid: string): Relation =>
    uid === me ? 'self' : friends?.some((f) => f.uid === uid) ? 'friend' : requests?.some((r) => r.from === uid) ? 'received' : outgoing.includes(uid) ? 'sent' : 'none'

  // Username search: everyone whose username starts with what you typed.
  const [q, setQ] = useState('')
  const [found, setFound] = useState<Person[]>([])
  const [searchMsg, setSearchMsg] = useState('')
  const [searching, setSearching] = useState(false)
  const name = q.trim().replace(/^@/, '').toLowerCase()
  useEffect(() => {
    setFound([])
    setSearchMsg('')
    setSearching(false)
    if (!name) return
    if (!/^[a-z0-9_]{1,20}$/.test(name)) return setSearchMsg('Usernames only have lowercase letters, numbers and _.')
    let live = true
    setSearching(true)
    const t = setTimeout(async () => {
      const r = await searchUsernames(name).catch(() => null)
      if (!live) return
      setSearching(false)
      if (!r) return setSearchMsg('Couldn’t search right now. Check your connection.')
      if (!r.length) return setSearchMsg(`No one on Peek starts with @${name}.`)
      setFound(r)
    }, 300)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [name, nonce])

  const run = async (key: string, fn: () => Promise<unknown>, ok: string, fail: string) => {
    setBusy(key)
    setStatus('')
    try {
      await fn()
      setStatus(ok)
    } catch {
      setStatus(fail)
    } finally {
      setBusy(null)
    }
  }

  const add = ({ uid, card }: Person) => {
    const who = `@${card.username}`
    return relation(uid) === 'received'
      ? run(uid, () => accept(me, uid), `You and ${who} are friends now.`, 'Couldn’t add them. Try again?')
      : run(uid, () => sendRequest(me, uid), `Request sent to ${who}.`, 'Couldn’t send that. Check your connection and try again.')
  }

  const personRow = (x: Person, last: boolean) => {
    const r = relation(x.uid)
    const active = r === 'none' || r === 'received'
    return (
      <li key={x.uid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: last ? 0 : '2px solid #EFE8D6' }}>
        <Avatar uid={x.uid} profile={x.card} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.card.displayName}</div>
          <div style={{ fontSize: 12, color: '#5A5A5A' }}>@{x.card.username}</div>
        </div>
        <button type="button" disabled={!active || busy === x.uid} onClick={() => add(x)} aria-label={`${resultButton[r]} ${x.card.displayName}`} style={{ ...smallBtn, ...(active ? {} : { background: '#FFFFFF', color: '#1A1A1A' }) }}>
          {busy === x.uid ? '…' : resultButton[r]}
        </button>
      </li>
    )
  }
  const listBox: React.CSSProperties = { listStyle: 'none', margin: 0, padding: 0, background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 20, overflow: 'hidden' }

  const sorted = [...(friends ?? [])].sort((a, b) => (profiles[a.uid]?.displayName ?? '').localeCompare(profiles[b.uid]?.displayName ?? ''))

  return (
<PullToRefresh onRefresh={refresh}>
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "20px 20px 130px"}}>

  <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px"}}>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "34px", letterSpacing: "-1px"}}>friends</h1>
  </div>

  <p role="status" aria-live="polite" style={{ margin: status ? '0 0 12px' : 0, fontSize: 14, fontWeight: 700 }}>{status}</p>

  <form role="search" onSubmit={(e) => e.preventDefault()}>
    <label htmlFor="friend-search" style={{display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "6px"}}>Find by username</label>
    <div style={{height: "50px", boxSizing: "border-box", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", gap: "10px", padding: "0 14px", marginBottom: found.length || searchMsg || searching ? "10px" : "22px"}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>
      <input id="friend-search" type="search" placeholder="@username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} aria-describedby="search-result" style={{flex: "1", minWidth: 0, border: "0", outline: "none", fontFamily: "inherit", fontSize: "16px", background: "transparent", color: "#1A1A1A"}} />
    </div>
  </form>
  <div id="search-result" aria-live="polite" aria-busy={searching} style={{ marginBottom: found.length || searchMsg || searching ? 22 : 0 }}>
    {searching && <><p className="sr-only">Searching…</p><ul aria-hidden="true" style={listBox}><RowSkeleton /><RowSkeleton last /></ul></>}
    {searchMsg && <p style={{ margin: 0, fontSize: 13, color: '#5A5A5A' }}>{searchMsg}</p>}
    {found.length > 0 && <ul style={{ ...listBox, boxShadow: '4px 4px 0 #1A1A1A' }}>{found.map((x, i) => personRow(x, i === found.length - 1))}</ul>}
  </div>

  {listError && <p role="alert" style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 700 }}>Couldn’t load your friends. Check your connection and pull to refresh.</p>}

  {!!requests?.length && (<>
  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700", display: "flex", alignItems: "center", gap: "8px"}}>Requests <span style={{padding: "2px 9px", borderRadius: "999px", background: "#FF4F8B", border: "2px solid #1A1A1A", fontSize: "12px"}}>{requests.length}</span></h2>
  <div style={{display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px"}}>
    {requests.map((r) => {
      const p = profiles[r.from]
      return (
      <div key={r.id} style={{background: "#FFE14D", border: "2.5px solid #1A1A1A", borderRadius: "20px", boxShadow: "4px 4px 0 #1A1A1A", padding: "10px 12px", display: "flex", alignItems: "center", gap: "10px"}}>
        {p === undefined ? <Skeleton w={44} h={44} r={22} /> : <Avatar uid={r.from} profile={p} size={44} />}
        <div style={{flex: "1", minWidth: "0"}}>
          {p === undefined ? nameSkeleton : (<>
          <div style={{fontWeight: "700", fontSize: "15px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{p?.displayName ?? 'Someone'}</div>
          <div style={{fontSize: "12px"}}>@{p?.username ?? '…'}</div>
          </>)}
        </div>
        <button type="button" aria-label={`Decline ${p?.displayName ?? 'request'}`} disabled={busy === r.id} onClick={() => run(r.id, () => decline(me, r.from), 'Request declined.', 'Couldn’t decline. Try again?')} style={{width: "44px", height: "44px", flexShrink: 0, borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center"}}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
        <button type="button" aria-label={`Add ${p?.displayName ?? ''}`} disabled={busy === r.id} onClick={() => run(r.id, () => accept(me, r.from), `You and ${p?.displayName ?? 'they'} are friends now.`, 'Couldn’t add them. Try again?')} style={smallBtn}>Add</button>
      </div>
    )})}
  </div>
  </>)}

  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700"}}>Your crew{friends ? ` · ${friends.length}` : ''}</h2>
  {friends === null ? (
    listError ? null : <div aria-busy="true"><p className="sr-only">Loading your friends…</p><ul aria-hidden="true" style={listBox}><RowSkeleton button={false} /><RowSkeleton button={false} /><RowSkeleton button={false} last /></ul></div>
  ) : friends.length === 0 ? (
    <p style={{ margin: 0, padding: 16, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 14, lineHeight: 1.45 }}>No one here yet. Search a username above, or add someone new below.</p>
  ) : (
  <ul style={{listStyle: "none", margin: 0, padding: 0, background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "20px", overflow: "hidden"}}>
    {sorted.map((f, i) => {
      const p = profiles[f.uid]
      return (
      <li key={f.uid} style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderBottom: i < sorted.length - 1 ? "2px solid #EFE8D6" : 0}}>
        {p === undefined ? <Skeleton w={40} h={40} r={20} /> : <Avatar uid={f.uid} profile={p} />}
        <div style={{flex: "1", minWidth: 0}}>
          {p === undefined ? nameSkeleton : (<>
          <div style={{fontWeight: "700", fontSize: "15px"}}>{p?.displayName ?? 'Someone'}</div>
          <div style={{fontSize: "12px", color: "#5A5A5A"}}>@{p?.username ?? '…'}</div>
          </>)}
        </div>
      </li>
    )})}
  </ul>
  )}

  <h2 style={{margin: "24px 0 10px", fontSize: "15px", fontWeight: "700"}}>New on Peek</h2>
  {recent === null ? (
    <div aria-busy="true"><p className="sr-only">Loading new members…</p><ul aria-hidden="true" style={listBox}><RowSkeleton /><RowSkeleton /><RowSkeleton last /></ul></div>
  ) : recent === 'error' ? (
    <div role="alert" style={{ padding: 16, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 14 }}>
      <p style={{ margin: '0 0 10px' }}>Couldn’t load new members.</p>
      <button type="button" onClick={() => (setRecent(null), loadRecent(false).catch(() => {}))} style={{ ...smallBtn, background: '#FFFFFF', color: '#1A1A1A' }}>Try again</button>
    </div>
  ) : recent.length === 0 ? (
    <p style={{ margin: 0, padding: 16, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 14 }}>You’re the newest one here.</p>
  ) : (
    <ul style={listBox}>{recent.map((x, i) => personRow(x, i === recent.length - 1))}</ul>
  )}

</div>
</PullToRefresh>
  )
}
