import { Link } from 'react-router-dom'

/** Sub-page header: back button + lowercase title, as on the settings design. */
export default function BackHeader({ to, back, title }: { to: string; back: string; title: string }) {
  return (
    <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 'clamp(8px, 2dvh, 18px)' }}>
      <Link to={to} aria-label={back} style={{ width: 44, height: 44, boxSizing: 'border-box', borderRadius: 14, border: '2.5px solid #1A1A1A', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
      </Link>
      <h1 style={{ margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 30, letterSpacing: -0.5 }}>{title}</h1>
    </header>
  )
}
