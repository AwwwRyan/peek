import type { CSSProperties } from 'react'

const btn: CSSProperties = { height: 56, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 700, fontSize: 16, textDecoration: 'none', boxSizing: 'border-box', width: '100%', fontFamily: 'inherit' }
export const btnDark: CSSProperties = { ...btn, background: '#1A1A1A', color: '#FFFFFF', border: 0, boxShadow: '4px 4px 0 #FF4F8B' }
export const btnLight: CSSProperties = { ...btn, background: '#FFFFFF', color: '#1A1A1A', border: '2.5px solid #1A1A1A', boxShadow: '4px 4px 0 #1A1A1A' }
export const btnPink: CSSProperties = { ...btn, height: 58, background: '#FF4F8B', color: '#1A1A1A', border: '2.5px solid #1A1A1A', boxShadow: '4px 4px 0 #1A1A1A', fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 19 }
export const input: CSSProperties = { width: '100%', boxSizing: 'border-box', height: 52, borderRadius: 16, border: '2.5px solid #1A1A1A', background: '#FFFFFF', padding: '0 14px', fontFamily: 'inherit', fontSize: 16, color: '#1A1A1A' }
export const label: CSSProperties = { display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }
export const errorText: CSSProperties = { margin: 0, fontSize: 13, fontWeight: 700, color: '#B0003A' }
