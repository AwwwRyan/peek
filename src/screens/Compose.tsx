import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'

export default function Compose() {
  const [mood, setMood] = useState('cozy')
  const moods = [
    { id: 'cozy', label: 'cozy', color: '#FFE14D', eyes: 'M8 10.5q1-1.2 2 0M14 10.5q1-1.2 2 0', mouth: 'M8.5 14.5q3.5 3 7 0' },
    { id: 'hyped', label: 'hyped', color: '#FF4F8B', eyes: 'M8 9l2 2M10 9l-2 2M14 9l2 2M16 9l-2 2', mouth: 'M8 14h8q-4 5-8 0' },
    { id: 'sleepy', label: 'sleepy', color: '#9EB1FF', eyes: 'M8 11h2.5M13.5 11H16', mouth: 'M9.5 15.5h5' },
    { id: 'focused', label: 'focused', color: '#8FD3FF', eyes: 'M8 10h3M13 10h3', mouth: 'M9 15h6' },
    { id: 'chill', label: 'chill', color: '#5BD08A', eyes: 'M8 10.5h2M14 10.5h2', mouth: 'M9 14.5q3 2 6 0' },
    { id: 'meh', label: 'meh', color: '#FFC98F', eyes: 'M8.5 10h1M14.5 10h1', mouth: 'M9 15.5q3-1.5 6 0' },
  ].map((m) => {
    const on = mood === m.id
    return { ...m, on, bg: on ? m.color : '#FFFFFF', shadow: on ? '4px 4px 0 #1A1A1A' : 'none', lift: on ? 'translate(-2px,-2px) rotate(-2deg)' : 'none', pick: () => setMood(m.id) }
  })
  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "20px 20px 0"}}>

  <header style={{display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px"}}>
    <Link to="/camera" aria-label="Retake" style={{width: "44px", height: "44px", boxSizing: "border-box", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6"></path></svg>
    </Link>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "26px", letterSpacing: "-0.5px"}}>nice one!</h1>
  </header>

  <div style={{display: "flex", gap: "14px", marginBottom: "18px"}}>
    <div style={{position: "relative", width: "150px", height: "200px", flexShrink: "0", borderRadius: "18px", border: "2.5px solid #1A1A1A", background: "#8FD3FF", overflow: "hidden", boxShadow: "4px 4px 0 #1A1A1A", transform: "rotate(-2deg)"}}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 150 200" preserveAspectRatio="xMidYMid slice"><circle cx="112" cy="50" r="20" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="2.5"></circle><path d="M0 140 Q40 105 80 132 T150 124 V200 H0 Z" fill="#5BD08A" stroke="#1A1A1A" strokeWidth="2.5"></path></svg>
      <div style={{position: "absolute", top: "8px", left: "8px", width: "46px", height: "62px", borderRadius: "9px", border: "2.5px solid #1A1A1A", background: "#FFB3CC", overflow: "hidden"}}>
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 104 140"><circle cx="52" cy="62" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="5"></circle><path d="M14 140 Q52 100 90 140" fill="#3D5AFE" stroke="#1A1A1A" strokeWidth="5"></path></svg>
      </div>
    </div>
    <div style={{flex: "1", display: "flex", flexDirection: "column", gap: "6px"}}>
      <label htmlFor="caption" style={{fontSize: "13px", fontWeight: "700"}}>Caption</label>
      <textarea id="caption" placeholder="what's happening?" style={{flex: "1", width: "100%", boxSizing: "border-box", resize: "none", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", padding: "12px", fontFamily: "inherit", fontSize: "14px", color: "#1A1A1A", outline: "none"}}></textarea>
    </div>
  </div>

  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700"}}>How's the day going?</h2>
  <div style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px", marginBottom: "18px"}}>
    {moods.map((m, i) => (<Fragment key={i}>
      <button aria-pressed={m.on} onClick={m.pick} style={{height: "56px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: m.bg, boxShadow: m.shadow, transform: m.lift, transition: "transform 300ms cubic-bezier(.34,1.56,.64,1), box-shadow 200ms ease", fontFamily: "inherit", fontWeight: "700", fontSize: "13px", color: "#1A1A1A", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px"}}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d={m.eyes} fill="none"></path><path d={m.mouth} fill="none"></path></svg>
        {m.label}
      </button>
    </Fragment>))}
  </div>

  <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "18px", marginBottom: "18px"}}>
    <label style={{display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", borderBottom: "2px solid #EFE8D6"}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
      <span style={{flex: "1", fontSize: "14px"}}><strong>Add location</strong> · Bandra</span>
      <input type="checkbox" defaultChecked style={{width: "22px", height: "22px", accentColor: "#3D5AFE"}} />
    </label>
    <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px"}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><circle cx="17" cy="9" r="2.5"></circle><path d="M17 14.5a5 5 0 0 1 4.5 5"></path></svg>
      <span style={{flex: "1", fontSize: "14px", fontWeight: "700"}}>Send to</span>
      <span style={{padding: "6px 12px", borderRadius: "999px", background: "#1A1A1A", color: "#FFFFFF", fontSize: "12px", fontWeight: "700"}}>All friends</span>
      <span style={{padding: "6px 12px", borderRadius: "999px", border: "2px solid #1A1A1A", fontSize: "12px", fontWeight: "700"}}>Close</span>
    </div>
  </div>

  <Link to="/" style={{height: "58px", borderRadius: "18px", background: "#FF4F8B", color: "#1A1A1A", textDecoration: "none", border: "2.5px solid #1A1A1A", boxSizing: "border-box", boxShadow: "4px 4px 0 #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "19px"}}>
    Send Peek
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6"></path></svg>
  </Link>
</div>
  )
}
