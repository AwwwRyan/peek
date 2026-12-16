import { Fragment } from 'react'
import { Link } from 'react-router-dom'

export default function Friends() {
  const requests = [
    { initials: 'AN', name: 'Ananya', mutual: '4 mutual friends', color: '#9EB1FF' },
    { initials: 'DV', name: 'Dev', mutual: 'From your invite link', color: '#5BD08A' },
  ]
  const friends = [
    { initials: 'RS', name: 'Riya', status: 'Peeked 2 min ago', streak: '24', color: '#FF4F8B' },
    { initials: 'KM', name: 'Kabir', status: 'Peeked 11 min ago', streak: '9', color: '#9EB1FF' },
    { initials: 'MP', name: 'Meera', status: 'Hasn’t peeked yet', streak: '3', color: '#FFC98F' },
  ]
  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", background: "#FFFBEF", fontFamily: "'DM Sans', sans-serif", color: "#1A1A1A", padding: "20px 20px 0"}}>

  <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px"}}>
    <h1 style={{margin: "0", fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "34px", letterSpacing: "-1px"}}>friends</h1>
    <button style={{height: "44px", padding: "0 16px", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#3D5AFE", color: "#FFFFFF", fontFamily: "inherit", fontWeight: "700", fontSize: "14px", boxShadow: "3px 3px 0 #1A1A1A", display: "flex", alignItems: "center", gap: "6px"}}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"></path><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"></path></svg>
      Invite link
    </button>
  </div>

  <label htmlFor="friend-search" style={{display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "6px"}}>Find by username</label>
  <div style={{height: "50px", borderRadius: "16px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", gap: "10px", padding: "0 14px", marginBottom: "22px"}}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>
    <input id="friend-search" placeholder="@username" style={{flex: "1", border: "0", outline: "none", fontFamily: "inherit", fontSize: "15px", background: "transparent", color: "#1A1A1A"}} />
  </div>

  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700", display: "flex", alignItems: "center", gap: "8px"}}>Requests <span style={{padding: "2px 9px", borderRadius: "999px", background: "#FF4F8B", border: "2px solid #1A1A1A", fontSize: "12px"}}>2</span></h2>
  <div style={{display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px"}}>
    {requests.map((r, i) => (<Fragment key={i}>
      <div style={{background: "#FFE14D", border: "2.5px solid #1A1A1A", borderRadius: "20px", boxShadow: "4px 4px 0 #1A1A1A", padding: "10px 12px", display: "flex", alignItems: "center", gap: "10px"}}>
        <div style={{width: "44px", height: "44px", borderRadius: "50%", background: r.color, border: "2.5px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: "14px", flexShrink: "0"}}>{r.initials}</div>
        <div style={{flex: "1", minWidth: "0"}}>
          <div style={{fontWeight: "700", fontSize: "15px"}}>{r.name}</div>
          <div style={{fontSize: "12px"}}>{r.mutual}</div>
        </div>
        <button aria-label="Decline" style={{width: "44px", height: "44px", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center"}}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
        <button style={{height: "44px", padding: "0 14px", borderRadius: "14px", border: "2.5px solid #1A1A1A", background: "#1A1A1A", color: "#FFFFFF", fontFamily: "inherit", fontWeight: "700", fontSize: "14px"}}>Add</button>
      </div>
    </Fragment>))}
  </div>

  <h2 style={{margin: "0 0 10px", fontSize: "15px", fontWeight: "700"}}>Your crew · 12</h2>
  <div style={{background: "#FFFFFF", border: "2.5px solid #1A1A1A", borderRadius: "20px", overflow: "hidden"}}>
    {friends.map((f, i) => (<Fragment key={i}>
      <div style={{display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderBottom: "2px solid #EFE8D6"}}>
        <div style={{width: "40px", height: "40px", borderRadius: "50%", background: f.color, border: "2.5px solid #1A1A1A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: "13px", flexShrink: "0"}}>{f.initials}</div>
        <div style={{flex: "1"}}>
          <div style={{fontWeight: "700", fontSize: "15px"}}>{f.name}</div>
          <div style={{fontSize: "12px", color: "#5A5A5A"}}>{f.status}</div>
        </div>
        <span style={{fontSize: "12px", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px"}}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#FF8A3D" stroke="#1A1A1A" strokeWidth="2" strokeLinejoin="round"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z"></path></svg>
          {f.streak}
        </span>
      </div>
    </Fragment>))}
  </div>

</div>
  )
}
