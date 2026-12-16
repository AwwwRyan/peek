import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { isIOS, isStandalone, promptInstall, useCanPrompt } from '../lib/install'
import { btnDark, btnLight } from './ui'

const step: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, lineHeight: 1.4 }
const num: React.CSSProperties = { width: 30, height: 30, flexShrink: 0, borderRadius: '50%', background: '#FFE14D', border: '2.5px solid #1A1A1A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14 }
const shareIcon = <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: '-3px' }}><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" /></svg>

/** "Add to Home Screen" guide: the browser's own prompt where there is one (Android/Chrome), steps elsewhere. */
export default function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion()
  const panel = useRef<HTMLDivElement>(null)
  const canPrompt = useCanPrompt()
  const [done, setDone] = useState(false)

  // While open: Escape closes, Tab stays inside, page behind doesn't scroll; focus goes back where it was.
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose()
      if (e.key !== 'Tab' || !panel.current) return
      const f = [...panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')]
      if (!f.length) return
      const [first, last] = [f[0], f[f.length - 1]]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) (e.preventDefault(), last.focus())
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      before?.focus()
    }
  }, [open, onClose])

  const install = async () => setDone(await promptInstall())

  let body: React.ReactNode
  if (isStandalone() || done) {
    body = <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45 }}>{done ? 'Installed. Open Peek from your Home Screen from now on.' : 'You’re already using the Home Screen app. Nothing else to do.'}</p>
  } else if (canPrompt) {
    body = (<>
      <p style={{ margin: '0 0 16px', fontSize: 15, lineHeight: 1.45 }}>Get Peek on your Home Screen: it opens full screen, like any other app, and can send you notifications.</p>
      <button type="button" onClick={install} style={btnDark}>Install Peek</button>
    </>)
  } else if (isIOS()) {
    body = (
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <li style={step}><span aria-hidden="true" style={num}>1</span><span>In <strong>Safari</strong>, tap <strong>Share</strong> {shareIcon} in the toolbar.</span></li>
        <li style={step}><span aria-hidden="true" style={num}>2</span><span>Scroll down and tap <strong>Add to Home Screen</strong>.</span></li>
        <li style={step}><span aria-hidden="true" style={num}>3</span><span>Tap <strong>Add</strong>, then open Peek from your Home Screen. That’s also where notifications work.</span></li>
      </ol>
    )
  } else {
    body = (
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <li style={step}><span aria-hidden="true" style={num}>1</span><span>Open your browser’s menu (<strong>⋮</strong> or <strong>…</strong>).</span></li>
        <li style={step}><span aria-hidden="true" style={num}>2</span><span>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
      </ol>
    )
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="install" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }}
          onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(26,26,26,0.45)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby="install-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}
            initial={{ y: reduce ? 0 : '100%' }} animate={{ y: 0 }} exit={{ y: reduce ? 0 : '100%' }} transition={{ duration: reduce ? 0 : 0.42, ease: [0.34, 1.3, 0.64, 1] }}
            style={{ width: '100%', maxWidth: 430, boxSizing: 'border-box', background: '#FFFBEF', borderTop: '3px solid #1A1A1A', borderRadius: '28px 28px 0 0', padding: '12px 20px calc(24px + env(safe-area-inset-bottom))', outline: 'none', fontFamily: "'DM Sans', sans-serif", color: '#1A1A1A' }}>
            <div aria-hidden="true" style={{ width: 44, height: 5, borderRadius: 3, background: '#1A1A1A', opacity: 0.25, margin: '0 auto 14px' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <img src="/icons/icon-192.png" alt="" width={48} height={48} style={{ borderRadius: 12 }} />
              <h2 id="install-title" style={{ margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 26, letterSpacing: -0.5, lineHeight: 1.05 }}>add peek to your home screen</h2>
            </div>
            {body}
            <button type="button" onClick={onClose} style={{ ...btnLight, height: 48, marginTop: 18, boxShadow: 'none' }}>{done || isStandalone() ? 'Done' : 'Not now'}</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
