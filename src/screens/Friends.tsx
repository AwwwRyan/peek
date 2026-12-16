import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '../app/session'
import Avatar from '../components/Avatar'
import { accept, decline, profileOf, relationTo, sendRequest, watchFriends, watchIncoming, type Friend, type FriendRequest, type Relation } from '../data/friends'
import { uidForUsername, USERNAME_RE, type Profile } from '../data/users'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time
function peekedText(p: Profile | undefined) {
  const d = p?.stats.lastPeekDate
  if (!d) return 'Hasn’t peeked yet'
  if (d === today()) return 'Peeked today'
  return `Last peeked ${new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
}

const smallBtn: React.CSSProperties = { height: 44, padding: '0 14px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#1A1A1A', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, flexShrink: 0 }

/** Resolves profiles for a list of uids (cached per session in profileOf). */
function useProfiles(uids: string[]) {
  const [map, setMap] = useState<Record<string, Profile | null>>({})
  const key = uids.join(',')
  useEffect(() => {
    let live = true
    Promise.all(uids.map(async (u) => [u, await profileOf(u)] as const)).then((pairs) => live && setMap(Object.fromEntries(pairs)))
    return () => {
      live = false
    }
  }, [key])
  return map
}

export default function Friends() {
  const { user, profile } = useSession()
  const me = user!.uid
  const [params, setParams] = useSearchParams()
  const [friends, setFriends] = useState<Friend[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [status, setStatus] = useState('')

  useEffect(() => watchFriends(me, setFriends), [me])
  useEffect(() => watchIncoming(me, setRequests), [me])

  const uids = useMemo(() => [...new Set([...friends.map((f) => f.uid), ...requests.flatMap((r) => [r.from, ...(r.via ? [r.via] : [])])])], [friends, requests])
  const profiles = useProfiles(uids)

  // Search
  const [q, setQ] = useState(params.get('add') ?? '')
  const [found, setFound] = useState<{ uid: string; username: string; rel: Relation } | null>(null)
  const [searchMsg, setSearchMsg] = useState('')
  const name = q.trim().replace(/^@/, '').toLowerCase()
  useEffect(() => {
    setFound(null)
    setSearchMsg('')
    if (!name) return
    if (!USERNAME_RE.test(name)) return setSearchMsg('Usernames are 3–20 lowercase letters, numbers or _.')
    let live = true
    const t = setTimeout(async () => {
      const uid = await uidForUsername(name).catch(() => null)
      if (!live) return
      if (!uid) return setSearchMsg(`No one on Peek is @${name}.`)
      const rel = await relationTo(me, uid)
      if (live) setFound({ uid, username: name, rel })
    }, 350)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [name, me])

  const run = async (key: string, fn: () => Promise<unknown>, ok: string, fail: string) => {
    setBusy(key)
    setStatus('')
    try {
      await fn()
      setStatus(ok)
    } catch (e) {
      if ((e as Error).message !== 'fof') setStatus(fail)
    } finally {
      setBusy(null)
    }
  }

  const add = (f: NonNullable<typeof found>) =>
    run('search', async () => {
      if (f.rel === 'received') await accept(me, f.uid)
      else if (!(await sendRequest(me, f.uid, friends.map((x) => x.uid)))) {
        setStatus(`@${f.username} only accepts requests from friends of friends.`)
        throw new Error('fof')
      }
      setFound({ ...f, rel: f.rel === 'received' ? 'friend' : 'sent' })
      if (params.has('add')) setParams({}, { replace: true })
    }, f.rel === 'received' ? `You and @${f.username} are friends now.` : `Request sent to @${f.username}.`, 'Couldn’t send that. Check your connection and try again.')

  const inviteUrl = `${location.origin}/i/${profile?.username}`
  const invite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Peek', text: `Come peek with me on Peek: @${profile?.username}`, url: inviteUrl })
      } catch {
        /* user closed the share sheet */
      }
      return
    }
    await navigator.clipboard.writeText(inviteUrl).then(() => setStatus('Invite link copied.'), () => setStatus(inviteUrl))
  }

  const sorted = [...friends].sort((a, b) => (profiles[a.uid]?.displayName ?? '').localeCompare(profiles[b.uid]?.displayName ?? ''))
  const resultButton: Record<Relation, string | null> = { none: 'Add', received: 'Accept', sent: 'Requested', friend: 'Friends', self: 'That’s you' }

  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "20px 20px 130px"}}>

  <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px"}}>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "34px", letterSpacing: "-1px"}}>friends</h1>
    <button type="button" onClick={invite} style={{height: "44px", padding: "0 16px", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#3D5AFE", color: "#FFFFFF", fontFamily: "inherit", fontWeight: "700", fontSize: "14px", boxShadow: "3px 3px 0 #1A1A1A", display: "flex", alignItems: "center", gap: "6px"}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"></path><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"></path></svg>
      Invite link
    </button>
  </div>

  <p role="status" aria-live="polite" style={{ margin: status ? '0 0 12px' : 0, fontSize: 14, fontWeight: 700 }}>{status}</p>

  <form role="search" onSubmit={(e) => e.preventDefault()}>
    <label htmlFor="friend-search" style={{display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "6px"}}>Find by username</label>
    <div style={{height: "50px", boxSizing: "border-box", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", gap: "10px", padding: "0 14px", marginBottom: found || searchMsg ? "10px" : "22px"}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>
      <input id="friend-search" type="search" placeholder="@username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} aria-describedby="search-result" style={{flex: "1", minWidth: 0, border: "0", outline: "none", fontFamily: "inherit", fontSize: "16px", background: "transparent", color: "#1A1A1A"}} />
    </div>
  </form>
  <div id="search-result" aria-live="polite" style={{ marginBottom: found || searchMsg ? 22 : 0 }}>
    {searchMsg && <p style={{ margin: 0, fontSize: 13, color: '#5A5A5A' }}>{searchMsg}</p>}
    {found && (
      <div style={{ background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 20, boxShadow: '4px 4px 0 #1A1A1A', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15 }}>@{found.username}</div>
        <button type="button" disabled={(found.rel !== 'none' && found.rel !== 'received') || busy === 'search'} onClick={() => add(found)} style={{ ...smallBtn, ...(found.rel === 'none' || found.rel === 'received' ? {} : { background: '#FFFFFF', color: '#1A1A1A' }) }}>
          {busy === 'search' ? '…' : resultButton[found.rel]}
        </button>
      </div>
    )}
  </div>

  {requests.length > 0 && (<>
  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700", display: "flex", alignItems: "center", gap: "8px"}}>Requests <span style={{padding: "2px 9px", borderRadius: "999px", background: "#FF4F8B", border: "2px solid #1A1A1A", fontSize: "12px"}}>{requests.length}</span></h2>
  <div style={{display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px"}}>
    {requests.map((r) => {
      const p = profiles[r.from]
      const sub = r.via ? `Friend of @${profiles[r.via]?.username ?? '…'}` : p?.invitedBy === me ? 'From your invite link' : 'Found you by username'
      return (
      <div key={r.id} style={{background: "#FFE14D", border: "2.5px solid #1A1A1A", borderRadius: "20px", boxShadow: "4px 4px 0 #1A1A1A", padding: "10px 12px", display: "flex", alignItems: "center", gap: "10px"}}>
        <Avatar uid={r.from} profile={p} size={44} />
        <div style={{flex: "1", minWidth: "0"}}>
          <div style={{fontWeight: "700", fontSize: "15px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{p?.displayName ?? '…'}</div>
          <div style={{fontSize: "12px"}}>{sub}</div>
        </div>
        <button type="button" aria-label={`Decline ${p?.displayName ?? 'request'}`} disabled={busy === r.id} onClick={() => run(r.id, () => decline(me, r.from), 'Request declined.', 'Couldn’t decline. Try again?')} style={{width: "44px", height: "44px", flexShrink: 0, borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center"}}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
        <button type="button" aria-label={`Add ${p?.displayName ?? ''}`} disabled={busy === r.id} onClick={() => run(r.id, () => accept(me, r.from), `You and ${p?.displayName ?? 'they'} are friends now.`, 'Couldn’t add them. Try again?')} style={smallBtn}>Add</button>
      </div>
    )})}
  </div>
  </>)}

  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700"}}>Your crew · {friends.length}</h2>
  {friends.length === 0 ? (
    <p style={{ margin: 0, padding: 16, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 14, lineHeight: 1.45 }}>No one here yet. Tap <strong>Invite link</strong> and send it to your people.</p>
  ) : (
  <ul style={{listStyle: "none", margin: 0, padding: 0, background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "20px", overflow: "hidden"}}>
    {sorted.map((f, i) => {
      const p = profiles[f.uid] ?? undefined
      return (
      <li key={f.uid} style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderBottom: i < sorted.length - 1 ? "2px solid #EFE8D6" : 0}}>
        <Avatar uid={f.uid} profile={p} />
        <div style={{flex: "1", minWidth: 0}}>
          <div style={{fontWeight: "700", fontSize: "15px"}}>{p?.displayName ?? '…'}</div>
          <div style={{fontSize: "12px", color: "#5A5A5A"}}>{peekedText(p)}</div>
        </div>
        <span aria-label={`${p?.stats.streak ?? 0} day streak`} style={{fontSize: "12px", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px"}}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#FF8A3D" stroke="#1A1A1A" strokeWidth="2" strokeLinejoin="round"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z"></path></svg>
          {p?.stats.streak ?? 0}
        </span>
      </li>
    )})}
  </ul>
  )}

</div>
  )
}
