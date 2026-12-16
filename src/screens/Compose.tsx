import { collection, getCountFromServer, query, where } from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../app/session'
import { btnPink, errorText } from '../components/ui'
import { sendPeek, type Mood } from '../data/peeks'
import { getDraft, setDraft } from '../lib/draft'
import { db } from '../lib/firebase'
import { currentArea } from '../lib/geo'

const MOOD_FACES: { id: Mood; color: string; eyes: string; mouth: string }[] = [
  { id: 'cozy', color: '#FFE14D', eyes: 'M8 10.5q1-1.2 2 0M14 10.5q1-1.2 2 0', mouth: 'M8.5 14.5q3.5 3 7 0' },
  { id: 'hyped', color: '#FF4F8B', eyes: 'M8 9l2 2M10 9l-2 2M14 9l2 2M16 9l-2 2', mouth: 'M8 14h8q-4 5-8 0' },
  { id: 'sleepy', color: '#9EB1FF', eyes: 'M8 11h2.5M13.5 11H16', mouth: 'M9.5 15.5h5' },
  { id: 'focused', color: '#8FD3FF', eyes: 'M8 10h3M13 10h3', mouth: 'M9 15h6' },
  { id: 'chill', color: '#5BD08A', eyes: 'M8 10.5h2M14 10.5h2', mouth: 'M9 14.5q3 2 6 0' },
  { id: 'meh', color: '#FFC98F', eyes: 'M8.5 10h1M14.5 10h1', mouth: 'M9 15.5q3-1.5 6 0' },
]
export { MOOD_FACES }

const chip = (on: boolean): React.CSSProperties => ({ minHeight: 36, padding: '0 12px', borderRadius: 999, fontFamily: 'inherit', fontSize: 12, fontWeight: 700, border: '2px solid #1A1A1A', background: on ? '#1A1A1A' : '#FFFFFF', color: on ? '#FFFFFF' : '#1A1A1A' })

export default function Compose() {
  const nav = useNavigate()
  const { user, profile } = useSession()
  // Read once: after sending, the draft is cleared while this screen is still animating out; it must not bounce to /camera.
  const [draft] = useState(getDraft)
  const urls = useMemo(() => draft && { back: URL.createObjectURL(draft.back), front: URL.createObjectURL(draft.front) }, [draft])
  useEffect(() => () => void (urls && (URL.revokeObjectURL(urls.back), URL.revokeObjectURL(urls.front))), [urls])

  const [caption, setCaption] = useState('')
  const [mood, setMood] = useState<Mood>('cozy')
  const [useLocation, setUseLocation] = useState(!!profile?.settings.locationDefault)
  const [area, setArea] = useState<string | null>(null)
  const [areaState, setAreaState] = useState<'idle' | 'finding' | 'failed'>('idle')
  const [audience, setAudience] = useState<'all' | 'close'>('all')
  const [closeCount, setCloseCount] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) getCountFromServer(query(collection(db, 'users', user.uid, 'friends'), where('close', '==', true))).then((c) => setCloseCount(c.data().count), () => setCloseCount(0))
  }, [user])

  // Only ask for location when the switch is on; the area name is all we keep.
  useEffect(() => {
    if (!useLocation || area) return
    let live = true
    setAreaState('finding')
    currentArea().then(
      (a) => live && (setArea(a), setAreaState('idle')),
      () => live && (setAreaState('failed'), setUseLocation(false)),
    )
    return () => {
      live = false
    }
  }, [useLocation, area])

  if (!draft || !urls) return <Navigate to="/camera" replace />

  const send = async () => {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      await sendPeek(user.uid, draft, { caption: caption.trim(), mood, area: useLocation ? area : null, audience })
      setDraft(null)
      nav('/', { replace: true })
    } catch {
      setError('Couldn’t send your Peek. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const locationText = !useLocation ? (areaState === 'failed' ? 'Couldn’t find your area' : 'Off') : areaState === 'finding' ? 'Finding your area…' : area ?? ''
  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "20px 20px 32px"}}>
  <header style={{display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px"}}>
    <Link to="/camera" aria-label="Retake" style={{width: "44px", height: "44px", boxSizing: "border-box", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6"></path></svg>
    </Link>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "26px", letterSpacing: "-0.5px"}}>nice one!</h1>
  </header>

  <div style={{display: "flex", gap: "14px", marginBottom: "18px"}}>
    <div style={{position: "relative", width: "150px", height: "200px", flexShrink: "0", borderRadius: "18px", border: "2.5px solid #1A1A1A", background: "#8FD3FF", overflow: "hidden", boxShadow: "4px 4px 0 #1A1A1A", transform: "rotate(-2deg)"}}>
      <img src={urls.back} alt="Your back camera photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{position: "absolute", top: "8px", left: "8px", width: "46px", height: "62px", borderRadius: "9px", border: "2.5px solid #1A1A1A", background: "#FFB3CC", overflow: "hidden"}}>
        <img src={urls.front} alt="Your selfie" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    </div>
    <div style={{flex: "1", display: "flex", flexDirection: "column", gap: "6px"}}>
      <label htmlFor="caption" style={{fontSize: "13px", fontWeight: "700"}}>Caption</label>
      <textarea id="caption" maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="what's happening?" aria-describedby="caption-count" style={{flex: "1", width: "100%", boxSizing: "border-box", resize: "none", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", padding: "12px", fontFamily: "inherit", fontSize: "16px", color: "#1A1A1A"}}></textarea>
      <span id="caption-count" style={{ fontSize: 12, color: '#5A5A5A', textAlign: 'right' }}>{caption.length}/200</span>
    </div>
  </div>

  <h2 id="mood-label" style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700"}}>How's the day going?</h2>
  <div role="radiogroup" aria-labelledby="mood-label" style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px", marginBottom: "18px"}}>
    {MOOD_FACES.map((m) => {
      const on = mood === m.id
      return (
      <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => setMood(m.id)} style={{height: "56px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: on ? m.color : '#FFFFFF', boxShadow: on ? '4px 4px 0 #1A1A1A' : 'none', transform: on ? 'translate(-2px,-2px) rotate(-2deg)' : 'none', transition: "transform 300ms cubic-bezier(.34,1.56,.64,1), box-shadow 200ms ease", fontFamily: "inherit", fontWeight: "700", fontSize: "13px", color: "#1A1A1A", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px"}}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d={m.eyes} fill="none"></path><path d={m.mouth} fill="none"></path></svg>
        {m.id}
      </button>
    )})}
  </div>

  <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "18px", marginBottom: "18px"}}>
    <label style={{display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", borderBottom: "2px solid #EFE8D6", minHeight: 44, boxSizing: 'border-box'}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
      <span style={{flex: "1", fontSize: "14px"}}><strong>Add location</strong> · <span aria-live="polite">{locationText}</span></span>
      <input type="checkbox" checked={useLocation} onChange={(e) => setUseLocation(e.target.checked)} style={{width: "22px", height: "22px", accentColor: "#3D5AFE"}} />
    </label>
    <div style={{display: "flex", alignItems: "center", gap: "8px", padding: "12px 14px", flexWrap: 'wrap'}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><circle cx="17" cy="9" r="2.5"></circle><path d="M17 14.5a5 5 0 0 1 4.5 5"></path></svg>
      <span id="audience-label" style={{flex: "1", fontSize: "14px", fontWeight: "700"}}>Send to</span>
      <div role="radiogroup" aria-labelledby="audience-label" style={{ display: 'flex', gap: 8 }}>
        <button type="button" role="radio" aria-checked={audience === 'all'} onClick={() => setAudience('all')} style={chip(audience === 'all')}>All friends</button>
        <button type="button" role="radio" aria-checked={audience === 'close'} disabled={!closeCount} onClick={() => setAudience('close')} style={{ ...chip(audience === 'close'), opacity: closeCount ? 1 : 0.45 }}>Close</button>
      </div>
      {closeCount === 0 && <p style={{ width: '100%', margin: '4px 0 0', fontSize: 12, color: '#5A5A5A' }}>Pick close friends in Settings to use this.</p>}
    </div>
  </div>

  {error && <p role="alert" style={{ ...errorText, marginBottom: 12 }}>{error}</p>}
  <button type="button" onClick={send} disabled={busy} style={{ ...btnPink, opacity: busy ? 0.7 : 1 }}>
    {busy ? 'Sending…' : 'Send Peek'}
    {!busy && <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6"></path></svg>}
  </button>
</div>
  )
}
