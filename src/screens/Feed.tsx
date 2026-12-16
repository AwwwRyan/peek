import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../app/session'
import Avatar from '../components/Avatar'
import PullToRefresh from '../components/PullToRefresh'
import PushCard from '../components/PushCard'
import Skeleton from '../components/Skeleton'
import { clearProfileCache, profileOf, watchFriends } from '../data/friends'
import { peekPage, photoURL, react, reactions, type Cursor, type Peek } from '../data/peeks'
import type { Card } from '../data/users'
import { MOOD_FACES } from './Compose'

type Tab = 'today' | 'close' | 'memories'
const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'close', label: 'Close friends' },
  { id: 'memories', label: 'Memories' },
]
const EMPTY: Record<Tab, string> = {
  today: 'Nothing here yet. Add some friends, or take the first Peek.',
  close: 'No Peeks from close friends yet.',
  memories: 'Your Peeks will show up here.',
}

function ago(p: Peek) {
  const ms = p.createdAt ? Date.now() - p.createdAt.toMillis() : 0
  const m = Math.floor(ms / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`
  return p.createdAt!.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const roundBtn: React.CSSProperties = { width: 44, height: 44, borderRadius: '50%', border: '2.5px solid #1A1A1A', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }

function PeekCard({ peek, me, tilt }: { peek: Peek; me: string; tilt: number }) {
  const [author, setAuthor] = useState<Card | null | undefined>(undefined) // undefined = loading
  const [back, setBack] = useState<string | null>(null)
  const [front, setFront] = useState<string | null>(null)
  const [swapped, setSwapped] = useState(false)
  const [ready, setReady] = useState<Record<string, 'ok' | 'broken'>>({}) // per image URL
  const [hearts, setHearts] = useState<{ count: number; mine: boolean } | null>(null)
  const [heartsFailed, setHeartsFailed] = useState(false) // then the heart stays disabled, with no endless shimmer

  useEffect(() => {
    let live = true
    profileOf(peek.authorId).then((c) => live && setAuthor(c))
    photoURL(peek.backPath).then((u) => live && setBack(u), () => {})
    photoURL(peek.frontPath).then((u) => live && setFront(u), () => {})
    reactions(peek.id, me).then((h) => live && setHearts(h), () => live && setHeartsFailed(true))
    return () => {
      live = false
    }
  }, [peek, me])

  const [saving, setSaving] = useState(false)
  const toggleHeart = async () => {
    if (!hearts || saving) return
    const before = hearts
    const on = !hearts.mine
    setHearts({ count: hearts.count + (on ? 1 : -1), mine: on }) // optimistic
    setSaving(true) // one save at a time, so a failure always reverts to what's really stored
    await react(peek.id, me, on).catch(() => setHearts(before))
    setSaving(false)
  }

  const mood = MOOD_FACES.find((m) => m.id === peek.mood) ?? MOOD_FACES[0]
  const name = author?.displayName ?? '…'
  const [big, small] = swapped ? [front, back] : [back, front]
  const img: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' }
  const mark = (u: string, v: 'ok' | 'broken') => setReady((r) => ({ ...r, [u]: v }))
  // An image shimmers until it has really loaded, not just until its URL is known.
  const photo = (u: string | null, alt: string) => (
    <>
      {u && ready[u] !== 'broken' && <img src={u} alt={alt} onLoad={() => mark(u, 'ok')} onError={() => mark(u, 'broken')} style={{ ...img, opacity: ready[u] === 'ok' ? 1 : 0, transition: 'opacity 200ms ease' }} />}
      {(!u || !ready[u]) && <Skeleton w="100%" h="100%" r={0} style={{ position: 'absolute', inset: 0 }} />}
      {u && ready[u] === 'broken' && <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, padding: 6, textAlign: 'center' }}>Photo unavailable</span>}
    </>
  )

  return (
    <article aria-label={`Peek from ${name}`} style={{ background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 24, boxShadow: '5px 5px 0 #1A1A1A', padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 2px 10px' }}>
        {author === undefined ? <Skeleton w={40} h={40} r={20} /> : <Avatar uid={peek.authorId} profile={author} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          {author === undefined && peek.authorId !== me ? <Skeleton w="40%" h={15} style={{ margin: '2px 0 4px' }} /> : (
            <div style={{ fontWeight: 700, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{peek.authorId === me ? 'You' : name}</div>
          )}
          <div style={{ fontSize: 12, color: '#5A5A5A', display: 'flex', alignItems: 'center', gap: 3 }}>
            {peek.area && (
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5A5A5A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
            )}
            {peek.area ? `${peek.area} · ` : ''}{ago(peek)}
          </div>
        </div>
        <span style={{ padding: '5px 10px 5px 6px', borderRadius: 999, background: mood.color, border: '2px solid #1A1A1A', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, transform: `rotate(${tilt * 3}deg)` }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d={mood.eyes} fill="none" /><path d={mood.mouth} fill="none" /></svg>
          {mood.id}
        </span>
      </div>

      <div style={{ position: 'relative', aspectRatio: '4 / 5', borderRadius: 16, overflow: 'hidden', border: '2.5px solid #1A1A1A', background: '#8FD3FF' }}>
        {photo(big, `${swapped ? 'Selfie' : 'Photo'} from ${name}`)}
        <button type="button" onClick={() => setSwapped(!swapped)} aria-label="Swap the two photos" style={{ position: 'absolute', top: 12, left: 12, width: 96, height: 128, padding: 0, borderRadius: 14, border: '3px solid #1A1A1A', background: '#FFB3CC', overflow: 'hidden', transform: 'rotate(-4deg)', boxShadow: '3px 3px 0 #1A1A1A' }}>
          <span style={{ position: 'relative', display: 'block', width: '100%', height: '100%' }}>{photo(small, '')}</span>
        </button>
        <div style={{ position: 'absolute', bottom: 12, right: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
          {hearts === null && !heartsFailed && <Skeleton w={28} h={28} r={14} />}
          {!!hearts?.count && (
            <span style={{ minWidth: 28, height: 28, padding: '0 8px', boxSizing: 'border-box', borderRadius: 999, background: '#FFFFFF', border: '2px solid #1A1A1A', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{hearts.count}</span>
          )}
          <button type="button" onClick={toggleHeart} disabled={!hearts || saving} aria-pressed={!!hearts?.mine} aria-label={`Heart this Peek${hearts?.count ? `, ${hearts.count} so far` : ''}`} style={{ ...roundBtn, background: hearts?.mine ? '#FF4F8B' : '#FFFFFF', transform: hearts?.mine ? 'scale(1.08)' : 'none', transition: 'transform 300ms cubic-bezier(.34,1.56,.64,1), background 150ms ease' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={hearts?.mine ? '#FFFFFF' : '#FF4F8B'} stroke="#1A1A1A" strokeWidth="2.2" strokeLinejoin="round"><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z" /></svg>
          </button>
          <Link to="/camera" aria-label="Reply with your own Peek" style={{ ...roundBtn, boxSizing: 'border-box', background: '#FFE14D' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          </Link>
        </div>
      </div>
      {peek.caption && <p style={{ margin: '10px 4px 2px', fontSize: 14, overflowWrap: 'anywhere' }}>{peek.caption}</p>}
    </article>
  )
}

function CardSkeleton() {
  return (
    <div aria-hidden="true" style={{ background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 24, boxShadow: '5px 5px 0 #1A1A1A', padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 2px 10px' }}>
        <Skeleton w={40} h={40} r={20} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton w="40%" h={14} />
          <Skeleton w="28%" h={11} />
        </div>
        <Skeleton w={72} h={28} r={14} />
      </div>
      <Skeleton w="100%" h="auto" r={16} style={{ aspectRatio: '4 / 5' }} />
      <Skeleton w="60%" h={14} style={{ margin: '12px 4px 2px' }} />
    </div>
  )
}

export default function Feed() {
  const { user, profile } = useSession()
  const me = user!.uid
  const [params, setParams] = useSearchParams()
  const tab = (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'today') as Tab
  const [peeks, setPeeks] = useState<Peek[]>([])
  const [next, setNext] = useState<Cursor>(null)
  // What's loading now, and what failed last: the first page, the next page, or a pull-to-refresh.
  type Kind = 'first' | 'more' | 'refresh'
  const [busy, setBusy] = useState<Kind | null>('first')
  const [failed, setFailed] = useState<Kind | null>(null)
  const [close, setClose] = useState<Set<string>>(new Set())
  const gen = useRef(0) // ignores pages that arrive after a tab switch

  useEffect(() => watchFriends(me, (f) => setClose(new Set(f.filter((x) => x.close).map((x) => x.uid)))), [me])

  const load = useCallback(async (after: Cursor, kind: Kind) => {
    const g = kind === 'more' ? gen.current : ++gen.current
    setBusy(kind)
    setFailed(null)
    try {
      const r = await peekPage(me, after, tab === 'memories')
      if (g !== gen.current) return
      // A refresh replaces the list only once the new page is in, so the old one stays visible meanwhile.
      setPeeks((p) => (kind === 'more' ? [...p, ...r.peeks] : r.peeks))
      setNext(r.next)
    } catch {
      if (g === gen.current) setFailed(kind)
    } finally {
      if (g === gen.current) setBusy(null)
    }
  }, [me, tab])

  useEffect(() => {
    setPeeks([])
    setNext(null)
    load(null, 'first')
  }, [load])

  const refresh = () => {
    clearProfileCache() // names and photos may have changed
    return load(null, 'refresh')
  }

  // Load the next page when the end of the list scrolls into view.
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Only a failed load-more pauses this (it has its own Try again); a failed refresh must not.
    if (!next || busy || failed === 'more' || !end.current) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && load(next, 'more'), { rootMargin: '400px' })
    io.observe(end.current)
    return () => io.disconnect()
  }, [next, busy, failed, load])

  // shortcut: "Close friends" filters loaded pages on the client; move to a query if feeds get long.
  const shown = tab === 'close' ? peeks.filter((p) => close.has(p.authorId)) : peeks

  return (
<PullToRefresh onRefresh={refresh}>
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", paddingBottom: "130px"}}>

  <header style={{display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 14px"}}>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "34px", letterSpacing: "-1px", display: "flex", alignItems: "center", gap: "6px"}}>
      <span style={{display: "inline-flex", width: "30px", height: "30px", borderRadius: "50%", background: "#FF4F8B", border: "2.5px solid #1A1A1A", alignItems: "center", justifyContent: "center"}}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"><circle cx="12" cy="12" r="4"></circle></svg>
      </span>peek
    </h1>
    <Link to="/profile" aria-label="Your profile" style={{width: "44px", height: "44px", borderRadius: "50%", background: "#FFB3CC", border: "2.5px solid #1A1A1A", boxSizing: "border-box", boxShadow: "3px 3px 0 #1A1A1A", overflow: "hidden", display: "block"}}>
      {profile?.photoURL ? <img src={profile.photoURL} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 124 124"><circle cx="62" cy="54" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="5"></circle><path d="M16 124 Q62 84 108 124" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="5"></path></svg>}
    </Link>
  </header>

  <div role="tablist" aria-label="Which Peeks" style={{display: "flex", gap: "8px", padding: "0 20px 16px", overflowX: "auto"}}>
    {TABS.map((t) => {
      const on = t.id === tab
      return (
        <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setParams(t.id === 'today' ? {} : { tab: t.id }, { replace: true })} style={{minHeight: 36, padding: "0 14px", borderRadius: "999px", border: "2px solid #1A1A1A", background: on ? "#1A1A1A" : "#FFFFFF", color: on ? "#FFFFFF" : "#1A1A1A", fontFamily: "inherit", fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap", flexShrink: 0}}>{t.label}</button>
      )
    })}
  </div>

  <div role="tabpanel" aria-busy={!!busy} style={{padding: "0 20px", display: "flex", flexDirection: "column", gap: "22px"}}>
    {tab === 'today' && <PushCard uid={me} />}
    {failed === 'refresh' && <p role="alert" style={{ margin: 0, padding: '10px 14px', background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 14, fontSize: 14, fontWeight: 700 }}>Couldn’t refresh. Check your connection and pull to try again.</p>}

    {busy === 'first' ? (<>
      <p className="sr-only">Loading Peeks…</p>
      <CardSkeleton />
      <CardSkeleton />
    </>) : failed === 'first' ? (
      <div role="alert" style={{ textAlign: 'center', padding: '24px 0' }}>
        <p style={{ margin: '0 0 10px', fontSize: 15 }}>Couldn’t load Peeks. Check your connection.</p>
        <button type="button" onClick={() => load(null, 'first')} style={{ minHeight: 44, padding: '0 18px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700 }}>Try again</button>
      </div>
    ) : (<>
      {shown.map((p, i) => <PeekCard key={p.id} peek={p} me={me} tilt={i % 2 ? -1 : 1} />)}

      {!busy && !next && shown.length === 0 && (
        <div style={{ padding: 18, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 15, lineHeight: 1.45 }}>
          <p style={{ margin: '0 0 12px' }}>{EMPTY[tab]}</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/camera" style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#FFE14D', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', textDecoration: 'none', color: '#1A1A1A' }}>Take a Peek</Link>
            {tab !== 'memories' && <Link to="/friends" style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#FFFFFF', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', textDecoration: 'none', color: '#1A1A1A' }}>Find friends</Link>}
          </div>
        </div>
      )}
      {busy === 'more' && (<><p className="sr-only">Loading more Peeks…</p><CardSkeleton /></>)}
      {failed === 'more' && (
        <div role="alert" style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 10px', fontSize: 14 }}>Couldn’t load more.</p>
          <button type="button" onClick={() => load(next, 'more')} style={{ minHeight: 44, padding: '0 18px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700 }}>Try again</button>
        </div>
      )}
    </>)}
    <div ref={end} aria-hidden="true" />
  </div>

</div>
</PullToRefresh>
  )
}
