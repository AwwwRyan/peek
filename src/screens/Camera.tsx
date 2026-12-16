import { Fragment } from 'react'
import { Link } from 'react-router-dom'

export default function Camera() {
  return (
<div style={{width: "100%", minHeight: "100dvh", boxSizing: "border-box", position: "relative", overflow: "hidden", background: "#1A1A1A", fontFamily: "'DM Sans', sans-serif", color: "#FFFFFF"}}>

  <header style={{display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 16px"}}>
    <Link to="/" aria-label="Close camera" style={{width: "44px", height: "44px", borderRadius: "14px", background: "#2E2E2E", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
    </Link>
    <div style={{fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.5px"}}>peek</div>
    <button aria-label="Flash" style={{width: "44px", height: "44px", borderRadius: "14px", background: "#2E2E2E", border: "0", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FFE14D" stroke="#FFE14D" strokeWidth="2" strokeLinejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"></path></svg>
    </button>
  </header>

  <div style={{position: "relative", margin: "0 14px", height: "560px", borderRadius: "28px", overflow: "hidden", border: "3px solid #FFFFFF", background: "#8FD3FF"}}>
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 356 560" preserveAspectRatio="xMidYMid slice"><circle cx="260" cy="130" r="44" fill="#FFE14D" stroke="#1A1A1A" strokeWidth="3"></circle><path d="M0 390 Q90 300 180 370 T356 350 V560 H0 Z" fill="#5BD08A" stroke="#1A1A1A" strokeWidth="3"></path><path d="M0 455 Q110 405 220 445 T356 435 V560 H0 Z" fill="#2FB36B" stroke="#1A1A1A" strokeWidth="3"></path><rect x="140" y="330" width="24" height="70" fill="#8B5A2B" stroke="#1A1A1A" strokeWidth="3"></rect><circle cx="152" cy="314" r="38" fill="#2FB36B" stroke="#1A1A1A" strokeWidth="3"></circle></svg>

    <div style={{position: "absolute", top: "14px", left: "14px", width: "108px", height: "146px", borderRadius: "18px", border: "3px solid #1A1A1A", background: "#FFB3CC", overflow: "hidden", boxShadow: "0 0 0 3px #FFFFFF", transform: "rotate(-3deg)"}}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 104 140"><circle cx="52" cy="62" r="28" fill="#FFD9B8" stroke="#1A1A1A" strokeWidth="3"></circle><circle cx="42" cy="58" r="3.5" fill="#1A1A1A"></circle><circle cx="62" cy="58" r="3.5" fill="#1A1A1A"></circle><path d="M40 72 Q52 84 64 72" fill="none" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round"></path><path d="M14 140 Q52 100 90 140" fill="#3D5AFE" stroke="#1A1A1A" strokeWidth="3"></path></svg>
    </div>

    <button style={{position: "absolute", left: "50%", bottom: "16px", transform: "translateX(-50%)", height: "36px", padding: "0 14px", borderRadius: "999px", background: "rgba(26,26,26,0.75)", color: "#FFFFFF", border: "2px solid #FFFFFF", fontFamily: "inherit", fontWeight: "700", fontSize: "13px"}}>1×</button>
  </div>

  <div style={{position: "absolute", left: "0", right: "0", bottom: "40px", display: "flex", alignItems: "center", justifyContent: "center", gap: "44px"}}>
    <span aria-hidden="true" style={{width: "52px", height: "52px"}}></span>
    <Link to="/send" aria-label="Take Peek with both cameras" style={{width: "84px", height: "84px", boxSizing: "border-box", borderRadius: "50%", background: "#FFE14D", border: "5px solid #FFFFFF", boxShadow: "0 0 0 4px #FF4F8B", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <span style={{width: "54px", height: "54px", boxSizing: "border-box", borderRadius: "50%", background: "#FF4F8B", border: "3px solid #1A1A1A"}}></span>
    </Link>
    <button aria-label="Swap which camera is the big one" style={{width: "52px", height: "52px", borderRadius: "16px", background: "#2E2E2E", border: "2px solid #5A5A5A", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9a8 8 0 0 1 14-3l2 2"></path><path d="M20 4v4h-4"></path><path d="M20 15a8 8 0 0 1-14 3l-2-2"></path><path d="M4 20v-4h4"></path></svg>
    </button>
  </div>
</div>
  )
}
