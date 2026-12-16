import { collection, doc, getCountFromServer, updateDoc } from 'firebase/firestore'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../app/session'
import AvatarCapture from '../components/AvatarCapture'
import PullToRefresh from '../components/PullToRefresh'
import Skeleton from '../components/Skeleton'
import { dayIn, yesterdayOf } from '../../functions/src/streak'
import { peekPage, photoURL, type Peek } from '../data/peeks'
import { uploadAvatar } from '../data/users'
import { db } from '../lib/firebase'

/** The stored streak is from your last Peek; once a whole day passes without one, it's broken. */
function liveStreak(s: { streak: number; lastPeekDate: string | null }) {
  const today = dayIn(new Date())
  return s.lastPeekDate === today || s.lastPeekDate === yesterdayOf(today) ? s.streak : 0
}

export default function Profile() {
  const { user, profile } = useSession()
  const [friendCount, setFriendCount] = useState<number | null | 'error'>(null) // null = loading
  const [capturing, setCapturing] = useState(false)
  const [saving, setSaving] = useState(false)
  const onPhoto = useCallback(async (b: Blob) => {
    setCapturing(false)
    if (!user) return
    setSaving(true)
    try {
      // Same path every time, so add a version param to bust the cached image.
      const url = await uploadAvatar(user.uid, b)
      await updateDoc(doc(db, 'profiles', user.uid), { photoURL: `${url}&v=${Date.now()}` })
    } finally {
      setSaving(false)
    }
  }, [user])
  const onCancel = useCallback(() => setCapturing(false), [])
  const [memories, setMemories] = useState<Peek[] | null | 'error'>(null) // null = loading

  // keep: a refresh that fails keeps what's on screen instead of swapping it for an error.
  const load = useCallback(async (keep: boolean) => {
    if (!user) return
    const [count, mem] = await Promise.allSettled([
      // One aggregate read instead of loading the whole friends list.
      getCountFromServer(collection(db, 'users', user.uid, 'friends')).then((c) => c.data().count),
      peekPage(user.uid, null, true, 9).then((r) => r.peeks),
    ])
    if (count.status === 'fulfilled') setFriendCount(count.value)
    else setFriendCount((old) => (keep && typeof old === 'number' ? old : 'error'))
    if (mem.status === 'fulfilled') setMemories(mem.value)
    else setMemories((old) => (keep && Array.isArray(old) ? old : 'error'))
    if (count.status === 'rejected' || mem.status === 'rejected') throw new Error('load')
  }, [user])
  useEffect(() => {
    load(false).catch(() => {})
  }, [load])
  const [refreshFailed, setRefreshFailed] = useState(false)
  const refresh = () => (setRefreshFailed(false), load(true).catch(() => setRefreshFailed(true)))
  if (!profile) return null
  return (
<PullToRefresh onRefresh={refresh}>
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", paddingBottom: "130px"}}>

  <div style={{height: "150px", background: "#3D5AFE", borderBottom: "3px solid #1A1A1A", position: "relative"}}>
    <svg aria-hidden="true" style={{position: "absolute", left: "24px", top: "28px"}} width="34" height="34" viewBox="0 0 24 24" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="2" strokeLinejoin="round"><path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z"></path></svg>
    <svg aria-hidden="true" style={{position: "absolute", right: "150px", top: "84px"}} width="22" height="22" viewBox="0 0 24 24" fill="#FF4F8B" stroke="#1A1A1A" strokeWidth="2" strokeLinejoin="round"><path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z"></path></svg>
    <Link to="/settings" aria-label="Settings" style={{position: "absolute", right: "20px", top: "20px", height: "44px", padding: "0 14px 0 10px", boxSizing: "border-box", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", boxShadow: "3px 3px 0 #1A1A1A", display: "flex", alignItems: "center", gap: "6px", textDecoration: "none", fontWeight: "700", fontSize: "14px", color: "#1A1A1A"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"></path></svg>
      Settings
    </Link>
  </div>

  <div style={{padding: "0 20px", marginTop: "-64px", position: "relative"}}>
    <div style={{position: "relative", width: "124px", height: "124px"}}>
      <div style={{width: "124px", height: "124px", borderRadius: "50%", background: "#FFB3CC", border: "4px solid #1A1A1A", boxSizing: "border-box", overflow: "hidden", boxShadow: "5px 5px 0 #1A1A1A"}}>
        {profile.photoURL ? <img src={profile.photoURL} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: saving ? 0.5 : 1 }} /> : <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 124 124"><circle cx="62" cy="54" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="3"></circle><circle cx="52" cy="50" r="3.5" fill="#1A1A1A"></circle><circle cx="72" cy="50" r="3.5" fill="#1A1A1A"></circle><path d="M50 64 Q62 76 74 64" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"></path><path d="M16 124 Q62 84 108 124" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="3"></path></svg>}
      </div>
      <button type="button" aria-label="Change profile picture" onClick={() => setCapturing(true)} disabled={saving} style={{position: "absolute", right: "-4px", bottom: "2px", width: "44px", height: "44px", borderRadius: "50%", background: "#FFE14D", border: "3px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center"}}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"></path><circle cx="12" cy="13" r="3.5"></circle></svg>
      </button>
    </div>

    <h1 style={{margin: "14px 0 2px", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "30px", letterSpacing: "-0.5px"}}>{profile.displayName}</h1>
    <div style={{fontSize: "14px", color: "#5A5A5A", marginBottom: "8px"}}>@{profile.username}{profile.city ? ` · ${profile.city}` : ""}</div>
    <p style={{margin: "0 0 18px", fontSize: "14px", lineHeight: "1.4"}}>{profile.bio}</p>

    <div style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "10px", marginBottom: "22px"}}>
      <div style={{background: "#FFE14D", border: "2.5px solid #1A1A1A", borderRadius: "18px", padding: "12px", boxShadow: "3px 3px 0 #1A1A1A"}}>
        <div style={{fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "26px"}}>{profile.stats.peeks}</div>
        <div style={{fontSize: "12px", fontWeight: "700"}}>peeks</div>
      </div>
      <div style={{background: "#FF4F8B", border: "2.5px solid #1A1A1A", borderRadius: "18px", padding: "12px", boxShadow: "3px 3px 0 #1A1A1A"}}>
        <div style={{fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "26px"}}>{liveStreak(profile.stats)}</div>
        <div style={{fontSize: "12px", fontWeight: "700"}}>day streak</div>
      </div>
      <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "18px", padding: "12px", boxShadow: "3px 3px 0 #1A1A1A"}}>
        <div style={{fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "26px"}}>{friendCount === null ? <Skeleton w={28} h={28} style={{ margin: '2px 0' }} /> : friendCount === 'error' ? '–' : friendCount}</div>
        <div style={{fontSize: "12px", fontWeight: "700"}}>friends</div>
      </div>
    </div>

    <div style={{display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "0 0 10px"}}>
      <h2 style={{margin: 0, fontSize: "15px", fontWeight: "700"}}>Your memories</h2>
      {Array.isArray(memories) && memories.length > 0 && <Link to="/?tab=memories" style={{fontSize: 13, fontWeight: 700, color: "#1A1A1A", minHeight: 44, display: "flex", alignItems: "center"}}>See all</Link>}
    </div>
    {refreshFailed && <p role="alert" style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700 }}>Couldn’t refresh. Check your connection and pull to try again.</p>}
    {memories === null ? (
      <div aria-busy="true">
        <p className="sr-only">Loading your memories…</p>
        <div aria-hidden="true" style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px"}}>
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} h={116} r={14} />)}
        </div>
      </div>
    ) : memories === 'error' ? (
      <div role="alert" style={{ padding: 16, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 14 }}>
        <p style={{ margin: '0 0 10px' }}>Couldn’t load your memories.</p>
        <button type="button" onClick={() => (setMemories(null), load(false).catch(() => {}))} style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700 }}>Try again</button>
      </div>
    ) : memories.length === 0 ? (
      <p style={{ margin: 0, padding: 16, background: '#FFFFFF', border: '2.5px dashed #1A1A1A', borderRadius: 20, fontSize: 14 }}>No Peeks yet. Your first one will show up here.</p>
    ) : (
    <div style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px"}}>
      {memories.map((m) => <Memory key={m.id} peek={m} />)}
    </div>
    )}
  </div>

  {capturing && <AvatarCapture onDone={onPhoto} onCancel={onCancel} />}
</div>
</PullToRefresh>
  )
}

function Memory({ peek }: { peek: Peek }) {
  const [back, setBack] = useState<string | null>(null)
  const [front, setFront] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    photoURL(peek.backPath).then(setBack, () => {})
    photoURL(peek.frontPath).then(setFront, () => {})
  }, [peek])
  const day = peek.createdAt?.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) ?? ''
  const img: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' }
  return (
    <Link to="/?tab=memories" aria-label={`Peek from ${day}`} style={{position: "relative", display: "block", height: "116px", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#8FD3FF", overflow: "hidden"}}>
      {back && <img src={back} alt="" onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} style={{ ...img, opacity: loaded ? 1 : 0, transition: 'opacity 200ms ease' }} />}
      {!loaded && <Skeleton w="100%" h="100%" r={0} style={{ position: 'absolute', inset: 0 }} />}
      <div style={{position: "absolute", top: "6px", left: "6px", width: "30px", height: "40px", borderRadius: "6px", border: "2px solid #1A1A1A", background: "#FFB3CC", overflow: "hidden"}}>{front && <img src={front} alt="" style={img} />}</div>
      <span style={{position: "absolute", left: "6px", bottom: "6px", padding: "2px 7px", borderRadius: "999px", background: "#FFFFFF", border: "1.5px solid #1A1A1A", fontSize: "11px", fontWeight: "700", color: "#1A1A1A"}}>{day}</span>
    </Link>
  )
}
