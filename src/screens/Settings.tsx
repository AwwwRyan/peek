import { Fragment, useState } from 'react'
import { signOut } from 'firebase/auth'
import { Link } from 'react-router-dom'
import { auth } from '../lib/firebase'
import { useSession } from '../app/session'

export default function Settings() {
  const { profile } = useSession()
  const [on, setOn] = useState<Record<string, boolean>>({ posts: true, requests: true, reacts: true, close: false })
  const you = [
    { title: 'Edit profile', sub: 'Photo, name, username, bio', color: '#FFB3CC', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
    { title: 'Close friends', sub: '5 people', color: '#5BD08A', icon: 'M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z' },
    { title: 'Invite link', sub: `${location.host}/i/${profile?.username ?? ''}`, color: '#8FD3FF', icon: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1' },
  ]
  const toggles = [
    ['posts', 'A friend posts a Peek'],
    ['requests', 'Someone sends a friend request'],
    ['reacts', 'Someone reacts to my Peek'],
    ['close', 'Only close friends post'],
  ].map(([id, title]) => ({
    title,
    aria: on[id],
    track: on[id] ? '#3D5AFE' : '#E4DED0',
    knob: on[id] ? '24px' : '2px',
    flip: () => setOn({ ...on, [id]: !on[id] }),
  }))
  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "20px 20px 0"}}>

  <header style={{display: "flex", alignItems: "center", gap: "12px", marginBottom: "18px"}}>
    <Link to="/profile" aria-label="Back to profile" style={{width: "44px", height: "44px", boxSizing: "border-box", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6"></path></svg>
    </Link>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "30px", letterSpacing: "-0.5px"}}>settings</h1>
  </header>

  <h2 style={{margin: "0 0 8px", fontSize: "13px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.06em"}}>You</h2>
  <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "18px", boxShadow: "4px 4px 0 #1A1A1A", marginBottom: "20px"}}>
    {you.map((r, i) => (<Fragment key={i}>
      <Link to="/" style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderBottom: "2px solid #EFE8D6", textDecoration: "none"}}>
        <span style={{width: "34px", height: "34px", borderRadius: "10px", background: r.color, border: "2px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: "0"}}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={r.icon}></path></svg>
        </span>
        <span style={{flex: "1"}}>
          <span style={{display: "block", fontWeight: "700", fontSize: "15px"}}>{r.title}</span>
          <span style={{display: "block", fontSize: "12px", color: "#5A5A5A"}}>{r.sub}</span>
        </span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round"><path d="M9 6l6 6-6 6"></path></svg>
      </Link>
    </Fragment>))}
  </div>

  <h2 style={{margin: "0 0 8px", fontSize: "13px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.06em"}}>Notify me when</h2>
  <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "18px", marginBottom: "20px"}}>
    {toggles.map((t, i) => (<Fragment key={i}>
      <div style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderBottom: "2px solid #EFE8D6"}}>
        <span style={{flex: "1", fontSize: "15px"}}>{t.title}</span>
        <button role="switch" aria-checked={t.aria} aria-label={t.title} onClick={t.flip} style={{width: "52px", height: "30px", borderRadius: "999px", border: "2.5px solid #1A1A1A", background: t.track, position: "relative", padding: "0", transition: "background 250ms ease"}}>
          <span style={{position: "absolute", top: "2px", left: t.knob, width: "21px", height: "21px", borderRadius: "50%", background: "#FFFFFF", border: "2px solid #1A1A1A", boxSizing: "border-box", transition: "left 350ms cubic-bezier(.34,1.56,.64,1)"}}></span>
        </button>
      </div>
    </Fragment>))}
  </div>

  <h2 style={{margin: "0 0 8px", fontSize: "13px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.06em"}}>Privacy</h2>
  <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "18px", marginBottom: "20px"}}>
    <div style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderBottom: "2px solid #EFE8D6"}}>
      <span style={{flex: "1", fontSize: "15px"}}>Show location by default</span>
      <span style={{fontSize: "13px", fontWeight: "700"}}>Area only</span>
    </div>
    <div style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px"}}>
      <span style={{flex: "1", fontSize: "15px"}}>Who can send me requests</span>
      <span style={{fontSize: "13px", fontWeight: "700"}}>Friends of friends</span>
    </div>
  </div>

  <div style={{display: "flex", gap: "10px"}}>
    <Link to="/" style={{flex: "1", height: "48px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFE14D", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", fontWeight: "700", fontSize: "14px"}}>Add to Home Screen</Link>
    <button type="button" onClick={() => signOut(auth)} style={{flex: "1", height: "48px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit", fontWeight: "700", fontSize: "14px"}}>Sign out</button>
  </div>
</div>
  )
}
