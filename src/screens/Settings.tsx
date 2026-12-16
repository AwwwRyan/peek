import { signOut } from 'firebase/auth'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../app/session'
import BackHeader from '../components/BackHeader'
import InstallSheet from '../components/InstallSheet'
import Skeleton from '../components/Skeleton'
import Switch from '../components/Switch'
import { updateSetting, type Settings as SettingsT } from '../data/users'
import { auth } from '../lib/firebase'
import { askCamera, cameraState, type CameraState } from '../lib/camera'
import { disablePush, enablePush, pushState, type PushState } from '../lib/push'

const h2: React.CSSProperties = { margin: '0 0 8px', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }
const box: React.CSSProperties = { background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 18, marginBottom: 'clamp(10px, 2.4dvh, 20px)', overflow: 'hidden' }
const row = (last: boolean): React.CSSProperties => ({ display: 'flex', alignItems: 'center', gap: 12, padding: '2px 14px', minHeight: 'clamp(48px, 7dvh, 56px)', boxSizing: 'border-box', borderBottom: last ? 0 : '2px solid #EFE8D6' })
const smallBtn: React.CSSProperties = { minHeight: 44, padding: '0 14px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#1A1A1A', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, flexShrink: 0 }

const notifyRows: [keyof SettingsT, string][] = [
  ['notifyPosts', 'A friend posts a Peek'],
  ['notifyRequests', 'Someone sends a friend request'],
  ['notifyReactions', 'Someone hearts my Peek'],
]

export default function Settings() {
  const { user, profile } = useSession()
  const me = user!.uid
  const [error, setError] = useState('')
  const [installOpen, setInstallOpen] = useState(false)
  const closeInstall = useCallback(() => setInstallOpen(false), []) // stable: the sheet's focus handling depends on it
  const [signingOut, setSigningOut] = useState(false)


  // Notifications on *this device* (the switches below are for your account, on every device).
  const [push, setPush] = useState<PushState | null>(null)
  const [pushBusy, setPushBusy] = useState(false)
  useEffect(() => {
    pushState().then(setPush, () => setPush('unsupported'))
  }, [])
  const turnOn = async () => {
    setPushBusy(true)
    setError('')
    try {
      setPush((await enablePush(me)) as PushState)
    } catch {
      setError('Couldn’t turn on notifications. Try again?')
    } finally {
      setPushBusy(false)
    }
  }

  // Camera on *this device*: the browser only asks once, so give people a button and a way out when it's blocked.
  const [cam, setCam] = useState<CameraState | null>(null)
  const [camBusy, setCamBusy] = useState(false)
  useEffect(() => {
    cameraState().then(setCam, () => setCam('unsupported'))
  }, [])
  const allowCamera = async () => {
    setCamBusy(true)
    setCam(await askCamera())
    setCamBusy(false)
  }

  // Firestore shows the change at once and undoes it if the write is refused.
  const set = (key: keyof SettingsT, value: boolean) => {
    setError('')
    updateSetting(me, key, value).catch(() => setError('Couldn’t save that. Check your connection and try again.'))
  }

  const out = async () => {
    setSigningOut(true)
    // Stop this device getting this account's notifications first. Capped: offline, the delete never completes.
    await Promise.race([disablePush(), new Promise((r) => setTimeout(r, 3000))])
    await signOut(auth).catch(() => (setSigningOut(false), setError('Couldn’t sign out. Try again?')))
  }

  if (!profile) return null
  const s = profile.settings
  const you = [
    { to: '/settings/profile', title: 'Edit profile', sub: 'Photo, name, bio', color: '#FFB3CC', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
  ]
  const device: Record<PushState, React.ReactNode> = {
    granted: 'Notifications are on for this device.',
    default: (<><span style={{ flex: 1 }}>Notifications are off on this device.</span><button type="button" onClick={turnOn} disabled={pushBusy} style={smallBtn}>{pushBusy ? 'Turning on…' : 'Turn on'}</button></>),
    denied: 'Notifications are blocked for Peek in this browser. Allow them in the site settings.',
    'home-screen': (<><span style={{ flex: 1 }}>On iPhone, notifications work once Peek is on your Home Screen.</span><button type="button" onClick={() => setInstallOpen(true)} style={smallBtn}>How</button></>),
    // Without the push key (see .env.example) nothing is supported yet; say that instead of blaming the browser.
    unsupported: import.meta.env.VITE_FIREBASE_VAPID_KEY ? 'This browser can’t show notifications.' : 'Notifications aren’t set up yet.',
  }

  const camera: Record<CameraState, React.ReactNode> = {
    granted: 'The camera is on for this device.',
    prompt: (<><span style={{ flex: 1 }}>The camera is off on this device.</span><button type="button" onClick={allowCamera} disabled={camBusy} style={smallBtn}>{camBusy ? 'Asking…' : 'Turn on'}</button></>),
    denied: 'The camera is blocked for Peek in this browser. Tap the lock icon next to the address, set Camera to Allow, then reload.',
    unsupported: 'The camera needs a secure (https) connection and a browser that supports it.',
  }

  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "clamp(12px, 2.4dvh, 20px) 20px clamp(12px, 2.4dvh, 32px)"}}>
  <BackHeader to="/profile" back="Back to profile" title="settings" />

  <p role="alert" style={{ margin: error ? '0 0 14px' : 0, fontSize: 14, fontWeight: 700, color: '#B0003A' }}>{error}</p>

  <h2 style={h2}>You</h2>
  <div style={{ ...box, boxShadow: '4px 4px 0 #1A1A1A' }}>
    {you.map((r, i) => (
      <Link key={r.to} to={r.to} style={{ ...row(i === you.length - 1), padding: '12px 14px', textDecoration: 'none', color: '#1A1A1A' }}>
        <span style={{width: "34px", height: "34px", borderRadius: "10px", background: r.color, border: "2px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: "0"}}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={r.icon}></path></svg>
        </span>
        <span style={{flex: "1"}}>
          <span style={{display: "block", fontWeight: "700", fontSize: "15px"}}>{r.title}</span>
          {r.sub === null ? <Skeleton w={70} h={11} style={{ display: 'block', marginTop: 4 }} /> : <span style={{display: "block", fontSize: "12px", color: "#5A5A5A"}}>{r.sub}</span>}
        </span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round"><path d="M9 6l6 6-6 6"></path></svg>
      </Link>
    ))}
  </div>

  <h2 style={h2}>Notify me when</h2>
  <div style={box}>
    <div aria-live="polite" style={{ ...row(false), background: '#FFF6CC', fontSize: 13, fontWeight: 700, lineHeight: 1.4, padding: '10px 14px' }}>
      {push === null ? <Skeleton w="70%" h={12} /> : device[push]}
    </div>
    {notifyRows.map(([key, title], i) => (
      <div key={key} style={row(i === notifyRows.length - 1)}>
        <span style={{ flex: 1, fontSize: 15 }}>{title}</span>
        <Switch on={s[key]} label={title} onChange={(v) => set(key, v)} />
      </div>
    ))}
  </div>

  <h2 style={h2}>Camera</h2>
  <div style={box}>
    <div aria-live="polite" style={{ ...row(true), background: '#FFF6CC', fontSize: 13, fontWeight: 700, lineHeight: 1.4, padding: '10px 14px' }}>
      {cam === null ? <Skeleton w="70%" h={12} /> : camera[cam]}
    </div>
  </div>

  <h2 style={h2}>Privacy</h2>
  <div style={box}>
    <div style={row(true)}>
      <span style={{ flex: 1 }}>
        <span style={{ display: 'block', fontSize: 15 }}>Add my area to new Peeks</span>
        <span style={{ display: 'block', fontSize: 12, color: '#5A5A5A' }}>Area name only, never your exact spot</span>
      </span>
      <Switch on={s.locationDefault} label="Add my area to new Peeks" onChange={(v) => set('locationDefault', v)} />
    </div>
  </div>

  <div style={{display: "flex", gap: "10px"}}>
    <button type="button" onClick={() => setInstallOpen(true)} style={{flex: "1", height: "48px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFE14D", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit", fontWeight: "700", fontSize: "14px", color: "#1A1A1A"}}>Add to Home Screen</button>
    <button type="button" onClick={out} disabled={signingOut} style={{flex: "1", height: "48px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit", fontWeight: "700", fontSize: "14px", color: "#1A1A1A", opacity: signingOut ? 0.6 : 1}}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
  </div>

  <InstallSheet open={installOpen} onClose={closeInstall} />
</div>
  )
}
