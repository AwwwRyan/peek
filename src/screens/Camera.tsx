import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { openBoth, openCamera, playing, problemText, setTorch, stopStream, type CameraProblem } from '../lib/camera'
import { setDraft } from '../lib/draft'
import { encode } from '../lib/image'

type Facing = 'environment' | 'user'
const other = (f: Facing): Facing => (f === 'environment' ? 'user' : 'environment')
const iconBtn: React.CSSProperties = { width: 44, height: 44, borderRadius: 14, background: '#2E2E2E', border: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }

export default function Camera() {
  const nav = useNavigate()
  const big = useRef<HTMLVideoElement>(null)
  const inset = useRef<HTMLVideoElement>(null)
  // dual: both streams live. single: one live stream, the other camera is grabbed right after on shutter.
  const streams = useRef<{ environment: MediaStream | null; user: MediaStream | null }>({ environment: null, user: null })
  const [mode, setMode] = useState<'loading' | 'dual' | 'single'>('loading')
  const [problem, setProblem] = useState<CameraProblem | null>(null)
  const [bigFacing, setBigFacing] = useState<Facing>('environment')
  const [flash, setFlash] = useState(false)
  const [zoom, setZoom] = useState<1 | 2>(1)
  const [busy, setBusy] = useState(false)
  const [whiteout, setWhiteout] = useState(false)
  // Fallback (one camera at a time), step two: the first photo as a thumbnail, which camera is live now, and the 3-2-1.
  const [firstUrl, setFirstUrl] = useState<string | null>(null)
  const [secondFacing, setSecondFacing] = useState<Facing | null>(null)
  const [count, setCount] = useState(0)
  const [lastSelfie] = useState(() => sessionStorage.getItem('peek.lastSelfie'))
  // Bumped by every camera open and by unmount; a stream that arrives after a newer bump is stopped, not kept.
  const gen = useRef(0)
  const stale = (g: number, ...s: (MediaStream | null)[]) => g !== gen.current && (s.forEach(stopStream), true)

  const stopAll = () => {
    stopStream(streams.current.environment)
    stopStream(streams.current.user)
    streams.current = { environment: null, user: null }
  }

  const start = useCallback(async () => {
    const g = ++gen.current
    stopAll()
    setProblem(null)
    setMode('loading')
    try {
      const { back, front } = await openBoth()
      if (stale(g, back, front)) return
      streams.current = { environment: back, user: front }
      setBigFacing('environment')
      setMode(front ? 'dual' : 'single')
    } catch (p) {
      setProblem(typeof p === 'string' ? (p as CameraProblem) : 'busy')
    }
  }, [])

  useEffect(() => {
    start()
    // iOS stops the camera when the app is backgrounded; reopen when we come back.
    const onVisible = () => {
      const live = Object.values(streams.current).some((s) => s?.getVideoTracks()[0]?.readyState === 'live')
      if (document.visibilityState === 'visible' && !live) start()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      gen.current++
      stopAll()
    }
  }, [start])

  // Attach streams to the video elements whenever the layout changes.
  useEffect(() => {
    if (mode === 'loading') return
    const s = streams.current
    if (big.current) big.current.srcObject = s[bigFacing] ?? s[other(bigFacing)]
    if (inset.current) inset.current.srcObject = mode === 'dual' ? s[other(bigFacing)] : null
  }, [mode, bigFacing])

  const swap = async () => {
    if (busy) return
    if (mode === 'dual') return setBigFacing(other(bigFacing))
    // Single mode: switch the one live camera.
    setBusy(true)
    const next = other(bigFacing)
    const g = ++gen.current
    try {
      stopAll()
      const s = await openCamera(next)
      if (stale(g, s)) return
      streams.current[next] = s
      setBigFacing(next)
    } catch (p) {
      setProblem(typeof p === 'string' ? (p as CameraProblem) : 'busy')
    } finally {
      setBusy(false)
    }
  }

  const grab = (v: HTMLVideoElement, zoomed: boolean) => {
    const w = v.videoWidth
    const h = v.videoHeight
    return encode(v, w, h, zoomed ? { crop: { x: w / 4, y: h / 4, w: w / 2, h: h / 2 } } : {})
  }

  const shoot = async () => {
    if (busy || mode === 'loading') return
    setBusy(true)
    try {
      const shots: Partial<Record<Facing, Blob>> = {}
      const backStream = streams.current.environment
      if (flash && bigFacing === 'environment' && (await setTorch(backStream, true))) await new Promise((r) => setTimeout(r, 250))
      if (mode === 'dual') {
        const [b, i] = await Promise.all([grab(big.current!, zoom === 2), grab(inset.current!, false)])
        shots[bigFacing] = b
        shots[other(bigFacing)] = i
        await setTorch(backStream, false)
      } else {
        shots[bigFacing] = await grab(big.current!, zoom === 2)
        await setTorch(backStream, false)
        // Cover the camera switch with a white flash; it doubles as a front "screen flash".
        setWhiteout(true)
        const next = other(bigFacing)
        const g = ++gen.current
        stopAll()
        const s = await openCamera(next)
        if (stale(g, s)) return
        streams.current[next] = s
        big.current!.srcObject = s
        await playing(big.current!)
        if (flash && next === 'environment') await setTorch(s, true)
        // Show the new camera live. For the selfie, count down so there's time to pose.
        setFirstUrl(URL.createObjectURL(shots[bigFacing]!))
        setSecondFacing(next)
        setWhiteout(false)
        if (next === 'user') {
          for (let n = 3; n > 0; n--) {
            setCount(n)
            await new Promise((r) => setTimeout(r, 1000))
            if (g !== gen.current) return // closed or restarted meanwhile
          }
          setCount(0)
        } else await new Promise((r) => setTimeout(r, 250)) // let exposure settle
        shots[next] = await grab(big.current!, false)
        await setTorch(s, false)
      }
      setDraft({ back: shots.environment!, front: shots.user! })
      // Small copy of the selfie for the inset next time in fallback mode. Session only: gone when the app closes.
      try {
        const bmp = await createImageBitmap(shots.user!)
        const thumb = await encode(bmp, bmp.width, bmp.height, { maxEdge: 160, maxBytes: 20_000 })
        const url = await new Promise<string>((r) => {
          const fr = new FileReader()
          fr.onload = () => r(fr.result as string)
          fr.readAsDataURL(thumb)
        })
        sessionStorage.setItem('peek.lastSelfie', url)
      } catch {
        /* the thumbnail is a nicety */
      }
      nav('/send')
    } catch (p) {
      setProblem(typeof p === 'string' ? (p as CameraProblem) : 'busy')
    } finally {
      setBusy(false)
      setWhiteout(false)
      setCount(0)
      setSecondFacing(null)
      setFirstUrl((u) => (u && URL.revokeObjectURL(u), null))
    }
  }

  if (problem)
    return (
      <div role="alert" style={{ minHeight: '100dvh', background: '#1A1A1A', color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32, textAlign: 'center' }}>
        <svg aria-hidden="true" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#FFE14D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /><path d="M3 3l18 18" stroke="#FF4F8B" /></svg>
        <p style={{ margin: 0, maxWidth: 300, fontSize: 17, lineHeight: 1.45 }}>{problemText[problem]}</p>
        <div style={{ display: 'flex', gap: 12 }}>
          {problem !== 'https' && problem !== 'none' && (
            <button type="button" onClick={start} style={{ height: 48, padding: '0 20px', borderRadius: 16, border: '2.5px solid #FFFFFF', background: '#FFE14D', color: '#1A1A1A', fontWeight: 700 }}>Try again</button>
          )}
          <Link to="/" style={{ height: 48, padding: '0 20px', borderRadius: 16, border: '2px solid #5A5A5A', background: '#2E2E2E', color: '#FFFFFF', fontWeight: 700, display: 'flex', alignItems: 'center', textDecoration: 'none' }}>Close</Link>
        </div>
      </div>
    )

  const facing = secondFacing ?? bigFacing
  const mirrorBig = facing === 'user'
  return (
    <div style={{ minHeight: '100dvh', boxSizing: 'border-box', position: 'relative', overflow: 'hidden', background: '#1A1A1A', fontFamily: "'DM Sans', sans-serif", color: '#FFFFFF', display: 'flex', flexDirection: 'column', paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 20px 16px' }}>
        <Link to="/" aria-label="Close camera" style={iconBtn}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </Link>
        <div style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 22, letterSpacing: -0.5 }}>peek</div>
        <button type="button" aria-label="Flash" aria-pressed={flash} onClick={() => setFlash(!flash)} style={iconBtn}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={flash ? '#FFE14D' : 'none'} stroke={flash ? '#FFE14D' : '#FFFFFF'} strokeWidth="2" strokeLinejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"></path>{!flash && <path d="M3 3l18 18" strokeLinecap="round" />}</svg>
        </button>
      </header>

      <div style={{ position: 'relative', margin: '0 14px', flex: 1, minHeight: 360, maxHeight: 560, borderRadius: 28, overflow: 'hidden', border: '3px solid #FFFFFF', background: '#2E2E2E' }}>
        <video ref={big} autoPlay playsInline muted aria-label={facing === 'environment' ? 'Back camera' : 'Front camera'} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `${mirrorBig ? 'scaleX(-1) ' : ''}scale(${secondFacing ? 1 : zoom})`, transition: 'transform 300ms ease' }} />
        <button type="button" onClick={swap} aria-label="Swap which camera is the big one" style={{ position: 'absolute', top: 14, left: 14, width: 108, height: 146, padding: 0, borderRadius: 18, border: '3px solid #1A1A1A', background: '#FFB3CC', overflow: 'hidden', boxShadow: '0 0 0 3px #FFFFFF', transform: 'rotate(-3deg)' }}>
          {mode === 'dual' ? (
            <video ref={inset} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: bigFacing === 'environment' ? 'scaleX(-1)' : undefined }} />
          ) : firstUrl ? (
            <img src={firstUrl} alt="Your first photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : lastSelfie ? (
            <img src={lastSelfie} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 104 140"><circle cx="52" cy="62" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="3"></circle><circle cx="42" cy="58" r="3.5" fill="#1A1A1A"></circle><circle cx="62" cy="58" r="3.5" fill="#1A1A1A"></circle><path d="M40 72 Q52 84 64 72" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"></path><path d="M14 140 Q52 100 90 140" fill="#3D5AFE" stroke="#1A1A1A" strokeWidth="3"></path></svg>
          )}
        </button>
        {count > 0 && <p role="status" aria-live="assertive" style={{ position: 'absolute', inset: 0, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 120, color: '#FFE14D', textShadow: '0 4px 0 #1A1A1A', pointerEvents: 'none' }}><span aria-label={`Selfie in ${count}`}>{count}</span></p>}
        {mode === 'loading' && <p role="status" style={{ position: 'absolute', inset: 0, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>Opening cameras…</p>}
        <button type="button" onClick={() => setZoom(zoom === 1 ? 2 : 1)} aria-label={`Zoom, currently ${zoom}×`} style={{ position: 'absolute', left: '50%', bottom: 16, transform: 'translateX(-50%)', minWidth: 48, height: 44, padding: '0 14px', borderRadius: 999, background: 'rgba(26,26,26,0.75)', color: '#FFFFFF', border: '2px solid #FFFFFF', fontWeight: 700, fontSize: 13 }}>{zoom}×</button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 44, paddingTop: 28 }}>
        <span aria-hidden="true" style={{ width: 52, height: 52 }}></span>
        <button type="button" onClick={shoot} disabled={busy || mode === 'loading'} aria-label="Take Peek with both cameras" style={{ width: 84, height: 84, boxSizing: 'border-box', borderRadius: '50%', background: '#FFE14D', border: '5px solid #FFFFFF', boxShadow: '0 0 0 4px #FF4F8B', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transform: busy ? 'scale(0.92)' : 'none', transition: 'transform 200ms cubic-bezier(.34,1.56,.64,1)' }}>
          <span style={{ width: 54, height: 54, boxSizing: 'border-box', borderRadius: '50%', background: '#FF4F8B', border: '3px solid #1A1A1A' }}></span>
        </button>
        <button type="button" onClick={swap} disabled={busy} aria-label="Swap which camera is the big one" style={{ width: 52, height: 52, borderRadius: 16, background: '#2E2E2E', border: '2px solid #5A5A5A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9a8 8 0 0 1 14-3l2 2"></path><path d="M20 4v4h-4"></path><path d="M20 15a8 8 0 0 1-14 3l-2-2"></path><path d="M4 20v-4h4"></path></svg>
        </button>
      </div>

      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, background: '#FFFFFF', opacity: whiteout ? 1 : 0, transition: whiteout ? 'opacity 60ms ease-out' : 'opacity 260ms ease-in', pointerEvents: 'none', zIndex: 10 }} />
    </div>
  )
}
