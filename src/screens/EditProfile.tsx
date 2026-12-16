import { useCallback, useState } from 'react'
import { useSession } from '../app/session'
import AvatarCapture from '../components/AvatarCapture'
import BackHeader from '../components/BackHeader'
import { btnPink, errorText, input, label } from '../components/ui'
import { setAvatar, updateCard } from '../data/users'

export default function EditProfile() {
  const { user, profile } = useSession()
  const me = user!.uid
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)

  // The photo saves straight away, like on the profile page.
  const onPhoto = useCallback(async (b: Blob) => {
    setCapturing(false)
    setPhotoBusy(true)
    setMsg(null)
    try {
      await setAvatar(me, b)
      setMsg({ ok: true, text: 'New photo saved.' })
    } catch {
      setMsg({ ok: false, text: 'Couldn’t save your photo. Try again?' })
    } finally {
      setPhotoBusy(false)
    }
  }, [me])
  const onCancel = useCallback(() => setCapturing(false), [])

  if (!profile) return null
  const name = displayName.trim()
  const changed = name !== profile.displayName || bio.trim() !== profile.bio
  const ok = name.length > 0 && changed && !busy

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ok) return
    setBusy(true)
    setMsg(null)
    try {
      await updateCard(me, { displayName: name, bio: bio.trim() })
      setMsg({ ok: true, text: 'Saved.' })
    } catch {
      setMsg({ ok: false, text: 'Couldn’t save. Check your connection and try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ minHeight: '100dvh', boxSizing: 'border-box', background: '#FFFBEF', padding: 'clamp(12px, 2.4dvh, 20px) 20px clamp(12px, 2.4dvh, 32px)', fontFamily: "'DM Sans', sans-serif", color: '#1A1A1A' }}>
      <BackHeader to="/settings" back="Back to settings" title="edit profile" />

      <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 2dvh, 18px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button type="button" onClick={() => setCapturing(true)} disabled={photoBusy} aria-label="Change profile photo" style={{ position: 'relative', width: 'clamp(72px, 12dvh, 104px)', height: 'clamp(72px, 12dvh, 104px)', flexShrink: 0, borderRadius: '50%', padding: 0, background: '#FFB3CC', border: '4px solid #1A1A1A', boxShadow: '4px 4px 0 #1A1A1A' }}>
            <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', opacity: photoBusy ? 0.5 : 1 }}>
              {profile.photoURL ? <img src={profile.photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (
                <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 124 124"><circle cx="62" cy="54" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="4" /><path d="M16 124 Q62 84 108 124" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="4" /></svg>
              )}
            </span>
            <span aria-hidden="true" style={{ position: 'absolute', right: -6, bottom: -2, width: 40, height: 40, borderRadius: '50%', background: '#FFE14D', border: '3px solid #1A1A1A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </span>
          </button>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.4 }}><strong>{photoBusy ? 'Saving photo…' : 'Profile photo'}</strong><br />Tap to take a new one.</p>
        </div>

        <div>
          <label htmlFor="name" style={label}>Name</label>
          <input id="name" required maxLength={40} autoComplete="given-name" value={displayName} onChange={(e) => (setDisplayName(e.target.value), setMsg(null))} aria-invalid={!name} style={input} />
          {!name && <p style={{ ...errorText, marginTop: 6 }}>Your friends need a name to see.</p>}
        </div>

        <div>
          <label htmlFor="username" style={label}>Username</label>
          <input id="username" value={`@${profile.username}`} readOnly aria-describedby="username-note" style={{ ...input, background: '#F3EEDF', color: '#5A5A5A' }} />
          <p id="username-note" style={{ margin: '6px 0 0', fontSize: 13, color: '#5A5A5A' }}>Usernames can’t be changed, so friends can always find you.</p>
        </div>

        <div>
          <label htmlFor="bio" style={label}>Bio <span style={{ fontWeight: 400, color: '#5A5A5A' }}>(optional)</span></label>
          <textarea id="bio" maxLength={120} rows={2} value={bio} onChange={(e) => (setBio(e.target.value), setMsg(null))} style={{ ...input, height: 'auto', padding: 12, resize: 'none' }} />
          <p aria-hidden="true" style={{ margin: '4px 0 0', fontSize: 12, color: '#5A5A5A', textAlign: 'right' }}>{bio.length}/120</p>
        </div>

        <p role="status" aria-live="polite" style={msg ? (msg.ok ? { margin: 0, fontSize: 14, fontWeight: 700, color: '#1E7A47' } : errorText) : { margin: 0 }}>{msg?.text}</p>
        <button type="submit" disabled={!ok} style={{ ...btnPink, opacity: ok ? 1 : 0.55 }}>{busy ? 'Saving…' : 'Save'}</button>
      </form>

      {capturing && <AvatarCapture onDone={onPhoto} onCancel={onCancel} />}
    </main>
  )
}
