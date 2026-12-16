import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../app/session'

export default function Feed() {
  const { profile } = useSession()
  const accent = '#FF4F8B'
  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", paddingBottom: "130px"}}>

  <header style={{display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 14px"}}>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "34px", letterSpacing: "-1px", display: "flex", alignItems: "center", gap: "6px"}}>
      <span style={{display: "inline-flex", width: "30px", height: "30px", borderRadius: "50%", background: accent, border: "2.5px solid #1A1A1A", alignItems: "center", justifyContent: "center"}}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"><circle cx="12" cy="12" r="4"></circle></svg>
      </span>peek
    </h1>
    <div style={{display: "flex", gap: "10px", alignItems: "center"}}>
      <button aria-label="Notifications" style={{width: "44px", height: "44px", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", boxShadow: "3px 3px 0 #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", position: "relative"}}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
        <span style={{position: "absolute", top: "-6px", right: "-6px", minWidth: "20px", height: "20px", borderRadius: "10px", background: "#3D5AFE", color: "#FFFFFF", fontSize: "11px", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #1A1A1A"}}>3</span>
      </button>
      <Link to="/profile" aria-label="Your profile" style={{width: "44px", height: "44px", borderRadius: "50%", background: "#FFB3CC", border: "2.5px solid #1A1A1A", boxSizing: "border-box", boxShadow: "3px 3px 0 #1A1A1A", overflow: "hidden", display: "block"}}>
        {profile?.photoURL ? <img src={profile.photoURL} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 124 124"><circle cx="62" cy="54" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="5"></circle><path d="M16 124 Q62 84 108 124" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="5"></path></svg>}
      </Link>
    </div>
  </header>

  <div style={{display: "flex", gap: "8px", padding: "0 20px 16px"}}>
    <span style={{padding: "8px 14px", borderRadius: "999px", background: "#1A1A1A", color: "#FFFFFF", fontSize: "13px", fontWeight: "700"}}>Today</span>
    <span style={{padding: "8px 14px", borderRadius: "999px", border: "2px solid #1A1A1A", fontSize: "13px", fontWeight: "700", background: "#FFFFFF"}}>Close friends</span>
    <span style={{padding: "8px 14px", borderRadius: "999px", border: "2px solid #1A1A1A", fontSize: "13px", fontWeight: "700", background: "#FFFFFF"}}>Memories</span>
  </div>

  <div style={{padding: "0 20px", display: "flex", flexDirection: "column", gap: "22px"}}>
    <article style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "24px", boxShadow: "5px 5px 0 #1A1A1A", padding: "12px"}}>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "2px 2px 10px"}}>
        <div style={{width: "40px", height: "40px", borderRadius: "50%", background: "#FF4F8B", border: "2.5px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: "14px", flexShrink: "0"}}>RS</div>
        <div style={{flex: "1", minWidth: "0"}}>
          <div style={{fontWeight: "700", fontSize: "15px"}}>Riya</div>
          <div style={{fontSize: "12px", color: "#5A5A5A", display: "flex", alignItems: "center", gap: "3px"}}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5A5A5A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
            Bandra · 2 min ago
          </div>
        </div>
        <span style={{padding: "5px 10px 5px 6px", borderRadius: "999px", background: "#FFE14D", border: "2px solid #1A1A1A", fontSize: "12px", fontWeight: "700", display: "flex", alignItems: "center", gap: "5px", transform: "rotate(3deg)"}}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M8 10.5q1-1.2 2 0M14 10.5q1-1.2 2 0" fill="none"></path><path d="M8.5 14.5q3.5 3 7 0" fill="none"></path></svg>
          cozy
        </span>
      </div>
      <div style={{position: "relative", height: "300px", borderRadius: "16px", overflow: "hidden", border: "2.5px solid #1A1A1A", background: "#8FD3FF"}}>
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 320 300" preserveAspectRatio="xMidYMid slice"><circle cx="240" cy="80" r="34" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="3"></circle><path d="M0 220 Q80 150 160 210 T320 190 V300 H0 Z" fill="#5BD08A" stroke="#1A1A1A" strokeWidth="3"></path><path d="M0 260 Q100 220 200 255 T320 245 V300 H0 Z" fill="#2FB36B" stroke="#1A1A1A" strokeWidth="3"></path></svg>
        <div style={{position: "absolute", top: "12px", left: "12px", width: "96px", height: "128px", borderRadius: "14px", border: "3px solid #1A1A1A", background: "#FFB3CC", overflow: "hidden", transform: "rotate(-4deg)", boxShadow: "3px 3px 0 #1A1A1A"}}>
          <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 96 128"><circle cx="48" cy="58" r="26" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="3"></circle><circle cx="39" cy="54" r="3" fill="#1A1A1A"></circle><circle cx="57" cy="54" r="3" fill="#1A1A1A"></circle><path d="M38 66 Q48 76 58 66" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"></path><path d="M14 128 Q48 92 82 128" fill="#3D5AFE" stroke="#1A1A1A" strokeWidth="3"></path></svg>
        </div>
        <div style={{position: "absolute", bottom: "12px", right: "12px", display: "flex", gap: "6px"}}>
          <button aria-label="React with a heart" style={{width: "44px", height: "44px", borderRadius: "50%", background: "#FFFFFF", border: "2.5px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FF4F8B" stroke="#1A1A1A" strokeWidth="2.2" strokeLinejoin="round"><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"></path></svg>
          </button>
          <button aria-label="Reply with your own Peek" style={{width: "44px", height: "44px", borderRadius: "50%", background: "#FFE14D", border: "2.5px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"></path><circle cx="12" cy="13" r="3.5"></circle></svg>
          </button>
        </div>
      </div>
      <p style={{margin: "10px 4px 2px", fontSize: "14px"}}>first chai of the day, sun finally showed up</p>
    </article>

    <article style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "24px", boxShadow: "5px 5px 0 #1A1A1A", padding: "12px"}}>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "2px 2px 10px"}}>
        <div style={{width: "40px", height: "40px", borderRadius: "50%", background: "#9EB1FF", border: "2.5px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: "14px", flexShrink: "0"}}>KM</div>
        <div style={{flex: "1", minWidth: "0"}}>
          <div style={{fontWeight: "700", fontSize: "15px"}}>Kabir</div>
          <div style={{fontSize: "12px", color: "#5A5A5A", display: "flex", alignItems: "center", gap: "3px"}}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5A5A5A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
            Powai · 11 min ago
          </div>
        </div>
        <span style={{padding: "5px 10px 5px 6px", borderRadius: "999px", background: "#9EB1FF", border: "2px solid #1A1A1A", fontSize: "12px", fontWeight: "700", display: "flex", alignItems: "center", gap: "5px", transform: "rotate(-3deg)"}}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M8 11h2.5M13.5 11H16" fill="none"></path><path d="M9.5 15.5h5" fill="none"></path></svg>
          sleepy
        </span>
      </div>
      <div style={{height: "200px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFC98F"}}></div>
    </article>
  </div>

</div>
  )
}
