import { GoogleAuthProvider, sendSignInLinkToEmail, signInWithPopup } from 'firebase/auth'
import { useState } from 'react'
import { btnDark, btnLight, errorText, input } from '../components/ui'
import { auth } from '../lib/firebase'
import { useFit } from '../lib/useFit'

export const EMAIL_KEY = 'peek.emailForSignIn'

function AuthButtons() {
  const [mode, setMode] = useState<'pick' | 'email' | 'sent'>('pick')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const google = async () => {
    setError('')
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
    } catch (e) {
      const code = (e as { code?: string }).code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setError('Google sign-in didn’t work. Try again?')
    }
  }
  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      // No email in the URL: the docs warn that enables session injection.
      await sendSignInLinkToEmail(auth, email, { url: `${location.origin}/finish-signin`, handleCodeInApp: true })
      localStorage.setItem(EMAIL_KEY, email)
      setMode('sent')
    } catch {
      setError('Couldn’t send the link. Check the address and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {mode === 'pick' && (
        <>
          <button type="button" onClick={google} style={btnDark}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 8v8M8 12h8"></path></svg>
            Continue with Google
          </button>
          <button type="button" onClick={() => setMode('email')} style={btnLight}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 7l9 6 9-6"></path></svg>
            Sign in with email link
          </button>
        </>
      )}
      {mode === 'email' && (
        <form onSubmit={sendLink} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label htmlFor="email" style={{ fontSize: 13, fontWeight: 700 }}>Your email</label>
          <input id="email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={input} />
          <button type="submit" disabled={busy} style={{ ...btnDark, opacity: busy ? 0.6 : 1 }}>{busy ? 'Sending…' : 'Send me a link'}</button>
          <button type="button" onClick={() => setMode('pick')} style={{ background: 'none', border: 0, fontWeight: 700, fontSize: 14, minHeight: 44, color: '#1A1A1A' }}>Back</button>
        </form>
      )}
      {mode === 'sent' && (
        <div role="status" style={{ background: '#FFFFFF', border: '2.5px solid #1A1A1A', borderRadius: 18, boxShadow: '4px 4px 0 #1A1A1A', padding: 16 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>Check your inbox</p>
          <p style={{ margin: '4px 0 0', fontSize: 14 }}>We sent a sign-in link to <strong>{email}</strong>. Open it on this phone.</p>
        </div>
      )}
      {error && <p role="alert" style={errorText}>{error}</p>}
      <p style={{margin: "2px 0 0", textAlign: "center", fontSize: "13px"}}>New here? Sign in and set up your profile.</p>
    </div>
  )
}

export default function SignIn() {
  // The collage is drawn 340px tall; it shrinks to the room left after the text and buttons, so nothing scrolls.
  const { box, scale } = useFit(340)
  return (
<div style={{width: "100%", height: "100dvh", boxSizing: "border-box", position: "relative", overflowX: "hidden", overflowY: "auto", background: "#FFE14D", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "max(20px, env(safe-area-inset-top)) 24px max(20px, env(safe-area-inset-bottom))", display: "flex", flexDirection: "column"}}>

  <div ref={box} style={{flex: "1 1 0", minHeight: 0, position: "relative"}}>
   {/* Anchored to the bottom, so spare height on tall phones sits above the collage. */}
   {scale > 0 && <div style={{position: "absolute", bottom: 0, left: 0, height: "340px", width: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: "bottom left"}}>
    <div style={{position: "absolute", right: "6px", top: "6px", width: "170px", height: "220px", borderRadius: "22px", background: "#2B2D6B", border: "3px solid #1A1A1A", boxShadow: "5px 5px 0 #1A1A1A", transform: "rotate(8deg)", overflow: "hidden"}}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 170 220"><circle cx="128" cy="40" r="14" fill="#FFF3C4" stroke="#1A1A1A" strokeWidth="2.5"></circle><path d="M20 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFE14D"></path><path d="M70 60l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#FFE14D"></path><path d="M0 120 Q85 90 170 120" fill="none" stroke="#FFE14D" strokeWidth="2" strokeDasharray="1 9" strokeLinecap="round"></path><circle cx="30" cy="112" r="5" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="2"></circle><circle cx="85" cy="103" r="5" fill="#FF4F8B" stroke="#1A1A1A" strokeWidth="2"></circle><circle cx="140" cy="112" r="5" fill="#8FD3FF" stroke="#1A1A1A" strokeWidth="2"></circle><path d="M0 170 H170 V220 H0 Z" fill="#8B5A2B" stroke="#1A1A1A" strokeWidth="3"></path><path d="M45 168 L55 120 H115 L125 168 Z" fill="#FF8A3D" stroke="#1A1A1A" strokeWidth="3" strokeLinejoin="round"></path><path d="M62 138 Q70 130 78 138 T94 138 T110 138" fill="none" stroke="#FFE14D" strokeWidth="3" strokeLinecap="round"></path><circle cx="72" cy="152" r="4" fill="#FF4F8B" stroke="#1A1A1A" strokeWidth="2"></circle><circle cx="98" cy="150" r="4" fill="#5BD08A" stroke="#1A1A1A" strokeWidth="2"></circle></svg>
      <div style={{position: "absolute", top: "10px", left: "10px", width: "52px", height: "70px", borderRadius: "10px", border: "2.5px solid #1A1A1A", background: "#9EB1FF", overflow: "hidden"}}>
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 52 70"><path d="M8 70 Q26 48 44 70" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="2.5"></path><circle cx="26" cy="32" r="14" fill="#C68B59" stroke="#1A1A1A" strokeWidth="2.5"></circle><path d="M12 30 Q14 14 26 15 Q38 14 40 30 Q34 22 26 23 Q18 22 12 30Z" fill="#1A1A1A"></path><path d="M20 33 q1.5-2 3 0M29 33 q1.5-2 3 0" fill="none" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"></path><path d="M21 38 q5 5 10 0" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2"></path></svg>
      </div>
    </div>

    <div style={{position: "absolute", left: "4px", top: "40px", width: "200px", height: "262px", borderRadius: "24px", background: "#FFC98F", border: "3px solid #1A1A1A", boxShadow: "6px 6px 0 #1A1A1A", transform: "rotate(-6deg)", overflow: "hidden"}}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 200 262" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="200" height="60" fill="#FF8A3D"></rect><rect x="0" y="60" width="200" height="40" fill="#FFB3CC"></rect><circle cx="140" cy="104" r="26" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="3"></circle><path d="M0 92 H18 V60 H34 V74 H48 V50 H64 V92 H80 V70 H92 V92 H200 V112 H0Z" fill="#3D2C5E" stroke="#1A1A1A" strokeWidth="2.5" strokeLinejoin="round"></path><rect x="22" y="66" width="4" height="5" fill="#FFE14D"></rect><rect x="53" y="58" width="4" height="5" fill="#FFE14D"></rect><rect x="53" y="72" width="4" height="5" fill="#FFE14D"></rect><path d="M0 112 H200 V178 H0Z" fill="#3D5AFE" stroke="#1A1A1A" strokeWidth="3"></path><path d="M14 132 q8-6 16 0 t16 0M90 150 q8-6 16 0 t16 0M150 126 q8-6 16 0 t16 0" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round"></path><path d="M0 178 H200 V262 H0Z" fill="#E4DED0" stroke="#1A1A1A" strokeWidth="3"></path><path d="M112 262 L118 196 Q119 188 128 188 H162 Q171 188 172 196 L178 262Z" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="3" strokeLinejoin="round"></path><path d="M119 212 H171 L176 262 H114Z" fill="#C68B59" stroke="#1A1A1A" strokeWidth="2.5" strokeLinejoin="round"></path><path d="M134 182 q-4-8 0-14 q4-6 0-12M150 182 q-4-8 0-14 q4-6 0-12" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round"></path></svg>
      <div style={{position: "absolute", top: "12px", left: "12px", width: "66px", height: "88px", borderRadius: "13px", border: "3px solid #1A1A1A", background: "#5BD08A", overflow: "hidden"}}>
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 66 88"><path d="M8 88 Q33 58 58 88" fill="#FF4F8B" stroke="#1A1A1A" strokeWidth="2.5"></path><circle cx="33" cy="42" r="17" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="2.5"></circle><path d="M14 40 Q12 18 33 20 Q54 18 52 40 Q48 28 40 28 Q34 34 22 30 Q18 34 14 40Z" fill="#6B3A1F" stroke="#1A1A1A" strokeWidth="2"></path><circle cx="26" cy="43" r="5" fill="none" stroke="#1A1A1A" strokeWidth="2"></circle><circle cx="40" cy="43" r="5" fill="none" stroke="#1A1A1A" strokeWidth="2"></circle><path d="M31 43h4" stroke="#1A1A1A" strokeWidth="2"></path><circle cx="21" cy="50" r="2.5" fill="#FF8FB0"></circle><circle cx="45" cy="50" r="2.5" fill="#FF8FB0"></circle><path d="M28 51 q5 4 10 0" fill="none" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round"></path></svg>
      </div>
    </div>

    <div style={{position: "absolute", left: "150px", top: "250px", padding: "6px 12px 6px 6px", borderRadius: "999px", background: "#FFFFFF", border: "2.5px solid #1A1A1A", boxShadow: "3px 3px 0 #1A1A1A", fontWeight: "700", fontSize: "13px", transform: "rotate(-4deg)", display: "flex", alignItems: "center", gap: "6px"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M8 10.5q1-1.2 2 0M14 10.5q1-1.2 2 0" fill="none"></path><path d="M8.5 14.5q3.5 3 7 0" fill="none"></path></svg>
      cozy · Marine Drive
    </div>
    <div style={{position: "absolute", left: "22px", top: "308px", padding: "6px 12px", borderRadius: "999px", background: "#FF4F8B", border: "2.5px solid #1A1A1A", fontWeight: "700", fontSize: "12px", transform: "rotate(-5deg)"}}>both cams, one tap</div>
    <svg aria-hidden="true" style={{position: "absolute", left: "0", top: "0"}} width="30" height="30" viewBox="0 0 24 24" fill="#3D5AFE" stroke="#1A1A1A" strokeWidth="2" strokeLinejoin="round"><path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z"></path></svg>
   </div>}
  </div>

  <h1 style={{margin: "8px 0 8px", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "clamp(38px, 6.2dvh, 52px)", lineHeight: "0.95", letterSpacing: "-2px"}}>peek at<br />your people.</h1>
  <p style={{margin: "0 0 16px", fontSize: "16px", lineHeight: "1.4", maxWidth: "300px"}}>Snap both cameras whenever something's worth sharing. Add a mood, send it to your people. No filters, no strangers.</p>

  <AuthButtons />
</div>
  )
}
