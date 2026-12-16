import { isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { btnDark, input, label } from '../components/ui'
import { auth } from '../lib/firebase'
import { EMAIL_KEY } from './SignIn'

const page: React.CSSProperties = { minHeight: '100dvh', boxSizing: 'border-box', background: '#FFE14D', padding: '56px 24px 32px', display: 'flex', flexDirection: 'column', gap: 16 }
const h1: React.CSSProperties = { margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 40, lineHeight: 1, letterSpacing: -1.5 }

export default function FinishSignIn() {
  const nav = useNavigate()
  const href = location.href
  const valid = isSignInWithEmailLink(auth, href)
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'ask' | 'busy' | 'error'>('busy')
  const started = useRef(false) // links are single-use; StrictMode runs effects twice in dev

  const finish = async (address: string) => {
    setState('busy')
    try {
      await signInWithEmailLink(auth, address, href)
      localStorage.removeItem(EMAIL_KEY)
      nav('/', { replace: true })
    } catch {
      setState('error')
    }
  }

  useEffect(() => {
    if (!valid || started.current) return
    started.current = true
    const saved = localStorage.getItem(EMAIL_KEY)
    // Opened on another device: we must ask for the email again (prevents session fixation).
    if (saved) finish(saved)
    else setState('ask')
  }, [])

  if (!valid || state === 'error')
    return (
      <main style={page}>
        <h1 style={h1}>that link didn’t work.</h1>
        <p style={{ margin: 0, fontSize: 16 }}>Sign-in links expire and only work once, and the email has to match. Ask for a new one.</p>
        <Link to="/signin" style={{ ...btnDark, marginTop: 'auto' }}>Back to sign in</Link>
      </main>
    )
  if (state === 'busy')
    return (
      <main style={page} aria-busy="true">
        <h1 style={h1}>signing you in…</h1>
      </main>
    )
  return (
    <main style={page}>
      <h1 style={h1}>one more step.</h1>
      <p style={{ margin: 0, fontSize: 16 }}>You opened the link on a different device. Type the email you used so we know it’s you.</p>
      <form onSubmit={(e) => (e.preventDefault(), finish(email))} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 'auto' }}>
        <label htmlFor="email" style={label}>Your email</label>
        <input id="email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={input} />
        <button type="submit" style={btnDark}>Sign in</button>
      </form>
    </main>
  )
}
