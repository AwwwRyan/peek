import { useEffect, useState } from 'react'
import { enablePush, pushState, type PushState } from '../lib/push'

const DISMISS_KEY = 'peek.pushCardDismissed'
const card: React.CSSProperties = { background: '#8FD3FF', border: '2.5px solid #1A1A1A', borderRadius: 20, boxShadow: '4px 4px 0 #1A1A1A', padding: 14, fontSize: 14, lineHeight: 1.45 }
const btn = (primary: boolean): React.CSSProperties => ({ minHeight: 44, padding: '0 16px', borderRadius: 14, border: '2.5px solid #1A1A1A', background: primary ? '#1A1A1A' : '#FFFFFF', color: primary ? '#FFFFFF' : '#1A1A1A', fontFamily: 'inherit', fontWeight: 700, fontSize: 14 })

/** Notification opt-in. Shown until you turn them on, block them, or tap "Not now". */
export default function PushCard({ uid }: { uid: string }) {
  const [state, setState] = useState<PushState | null>(null)
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    pushState().then(setState, () => setState('unsupported'))
  }, [])

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }
  const turnOn = async () => {
    setBusy(true)
    setMsg('')
    try {
      const p = await enablePush(uid)
      setState(p as PushState)
      if (p === 'granted') setMsg('Notifications are on.')
    } catch {
      setMsg('Couldn’t turn on notifications. Try again?')
    } finally {
      setBusy(false)
    }
  }

  if (msg === 'Notifications are on.') return <p role="status" style={{ ...card, margin: 0, background: '#5BD08A', fontWeight: 700 }}>{msg}</p>
  if (!state || dismissed || state === 'unsupported' || state === 'granted') return null

  return (
    <section aria-label="Notifications" style={card}>
      {state === 'default' && (<>
        <p style={{ margin: '0 0 10px' }}><strong>Know when friends peek.</strong> Get a notification when a friend posts, sends a request or hearts your Peek.</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={turnOn} disabled={busy} style={btn(true)}>{busy ? 'Turning on…' : 'Turn on'}</button>
          <button type="button" onClick={dismiss} disabled={busy} style={btn(false)}>Not now</button>
        </div>
      </>)}
      {state === 'home-screen' && (<>
        <p style={{ margin: '0 0 10px' }}><strong>Want notifications?</strong> On iPhone, first add Peek to your Home Screen: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>, and open Peek from there.</p>
        <button type="button" onClick={dismiss} style={btn(false)}>Got it</button>
      </>)}
      {state === 'denied' && (<>
        <p style={{ margin: '0 0 10px' }}>Notifications are blocked for Peek. You can allow them in your browser’s site settings.</p>
        <button type="button" onClick={dismiss} style={btn(false)}>OK</button>
      </>)}
      {msg && <p role="alert" style={{ margin: '10px 0 0', fontWeight: 700 }}>{msg}</p>}
    </section>
  )
}
