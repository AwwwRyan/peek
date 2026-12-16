import { signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../app/session'
import AvatarCapture from '../components/AvatarCapture'
import { btnPink, errorText, input, label } from '../components/ui'
import { createProfile, INVITER_KEY, uidForUsername, uploadAvatar, USERNAME_RE } from '../data/users'
import { auth, db } from '../lib/firebase'

type Check = 'idle' | 'checking' | 'free' | 'taken' | 'invalid'
const checkText: Record<Check, string> = {
  idle: '3–20 characters: lowercase letters, numbers, _',
  checking: 'Checking…',
  free: 'Nice, it’s yours.',
  taken: 'Taken. Try another.',
  invalid: '3–20 characters: lowercase letters, numbers, _',
}

export default function Onboarding() {
  const { user } = useSession()
  const nav = useNavigate()
  const storedInviter = localStorage.getItem(INVITER_KEY) ?? ''
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [displayName, setDisplayName] = useState(user?.displayName?.slice(0, 40) ?? '')
  const [username, setUsername] = useState('')
  const [check, setCheck] = useState<Check>('idle')
  const [bio, setBio] = useState('')
  const [inviter, setInviter] = useState(storedInviter)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Live availability check, debounced so typing doesn't fire a read per keystroke.
  useEffect(() => {
    if (!username) return setCheck('idle')
    if (!USERNAME_RE.test(username)) return setCheck('invalid')
    setCheck('checking')
    let live = true
    const t = setTimeout(async () => {
      const snap = await getDoc(doc(db, 'usernames', username)).catch(() => null)
      if (live) setCheck(snap?.exists() ? 'taken' : 'free')
    }, 400)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [username])

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const onPhoto = useCallback((b: Blob) => (setPhoto(b), setCapturing(false)), [])
  const onCancel = useCallback(() => setCapturing(false), [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || check !== 'free') return
    setBusy(true)
    setError('')
    try {
      const inviterName = inviter.trim().replace(/^@/, '').toLowerCase()
      let inviterUid: string | null = null
      if (inviterName) {
        inviterUid = await uidForUsername(inviterName)
        if (!inviterUid || inviterUid === user.uid) throw new Error('inviter')
      }
      const photoURL = photo ? await uploadAvatar(user.uid, photo) : null
      await createProfile(user.uid, { displayName: displayName.trim(), username, bio: bio.trim(), photoURL }, inviterUid)
      localStorage.removeItem(INVITER_KEY)
      nav('/', { replace: true })
    } catch (err) {
      if ((err as Error).message === 'inviter') {
        // A dead invite link must not lock onboarding: drop it so the "Who invited you?" field shows.
        localStorage.removeItem(INVITER_KEY)
        setError(`No one on Peek has the username @${inviter.replace(/^@/, '')}.`)
      } else {
        const taken = (await getDoc(doc(db, 'usernames', username)).catch(() => null))?.exists()
        if (taken) {
          setError('Someone just grabbed that username. Pick another.')
          setCheck('taken')
        } else if (!inviter.trim()) setError('Peek is invite-only. Enter the @username of the friend who invited you.')
        else setError('Couldn’t create your profile. Try again?')
      }
    } finally {
      setBusy(false)
    }
  }

  const ok = check === 'free' && displayName.trim().length > 0 && !busy
  return (
    <main style={{ minHeight: '100dvh', boxSizing: 'border-box', background: '#FFFBEF', padding: '28px 20px 32px' }}>
      <h1 style={{ margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 40, letterSpacing: -1.5, lineHeight: 1 }}>make it yours.</h1>
      <p style={{ margin: '8px 0 22px', fontSize: 15, color: '#5A5A5A' }}>
        {storedInviter ? <>You were invited by <strong style={{ color: '#1A1A1A' }}>@{storedInviter}</strong>.</> : 'Set up your profile so your friends recognise you.'}
      </p>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button type="button" onClick={() => setCapturing(true)} aria-label={preview ? 'Retake profile photo' : 'Take profile photo'} style={{ position: 'relative', width: 104, height: 104, flexShrink: 0, borderRadius: '50%', padding: 0, background: '#FFB3CC', border: '4px solid #1A1A1A', boxShadow: '4px 4px 0 #1A1A1A' }}>
            <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden' }}>
              {preview ? <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (
                <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 124 124"><circle cx="62" cy="54" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="4" /><path d="M16 124 Q62 84 108 124" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="4" /></svg>
              )}
            </span>
            <span aria-hidden="true" style={{ position: 'absolute', right: -6, bottom: -2, width: 40, height: 40, borderRadius: '50%', background: '#FFE14D', border: '3px solid #1A1A1A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </span>
          </button>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.4 }}><strong>Profile photo</strong><br />Taken with your camera. You can skip it for now.</p>
        </div>

        <div>
          <label htmlFor="name" style={label}>Name</label>
          <input id="name" required maxLength={40} autoComplete="given-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={input} />
        </div>

        <div>
          <label htmlFor="username" style={label}>Username</label>
          <div style={{ position: 'relative' }}>
            <span aria-hidden="true" style={{ position: 'absolute', left: 14, top: 15, fontWeight: 700 }}>@</span>
            <input id="username" required maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby="username-status" aria-invalid={check === 'taken' || check === 'invalid'} value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} style={{ ...input, paddingLeft: 32 }} />
          </div>
          <p id="username-status" aria-live="polite" style={{ margin: '6px 0 0', fontSize: 13, fontWeight: check === 'free' || check === 'taken' ? 700 : 400, color: check === 'taken' || (check === 'invalid' && username) ? '#B0003A' : check === 'free' ? '#1E7A47' : '#5A5A5A' }}>{checkText[check]}</p>
        </div>

        <div>
          <label htmlFor="bio" style={label}>Bio <span style={{ fontWeight: 400, color: '#5A5A5A' }}>(optional)</span></label>
          <textarea id="bio" maxLength={120} rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="professional overthinker, part-time runner" style={{ ...input, height: 'auto', padding: 12, resize: 'none' }} />
          <p aria-hidden="true" style={{ margin: '4px 0 0', fontSize: 12, color: '#5A5A5A', textAlign: 'right' }}>{bio.length}/120</p>
        </div>

        {!storedInviter && (
          <div>
            <label htmlFor="inviter" style={label}>Who invited you?</label>
            <input id="inviter" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="@friend" value={inviter} onChange={(e) => setInviter(e.target.value)} style={input} />
          </div>
        )}

        {error && <p role="alert" style={errorText}>{error}</p>}
        <button type="submit" disabled={!ok} style={{ ...btnPink, opacity: ok ? 1 : 0.55, marginTop: 4 }}>{busy ? 'Setting up…' : 'Let’s go'}</button>
        <button type="button" onClick={() => signOut(auth)} style={{ background: 'none', border: 0, minHeight: 44, fontWeight: 700, fontSize: 14, color: '#1A1A1A' }}>Use a different account</button>
      </form>

      {capturing && <AvatarCapture onDone={onPhoto} onCancel={onCancel} />}
    </main>
  )
}
