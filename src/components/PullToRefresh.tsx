import { useEffect, useRef, useState } from 'react'

const THRESHOLD = 72 // px of (dampened) pull needed to refresh
const MAX = 120
const MIN_SPIN = 600 // ms; keeps a very fast refresh from flashing

/**
 * Touch pull-to-refresh for a whole page. Only starts when the page is scrolled to the very top, so normal
 * scrolling is untouched. `onRefresh` should handle its own errors (show them in the page); the spinner
 * stays until it settles.
 */
export default function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown>; children: React.ReactNode }) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const s = useRef({ startY: null as number | null, pull: 0, refreshing: false, onRefresh })
  s.current.onRefresh = onRefresh

  useEffect(() => {
    const st = s.current
    const set = (p: number) => {
      st.pull = p
      setPull(p)
    }
    const onStart = (e: TouchEvent) => {
      // Not from inside a dialog (e.g. the profile-photo camera): that's not a pull on the page.
      const inDialog = (e.target as Element | null)?.closest?.('[role="dialog"]')
      st.startY = window.scrollY <= 0 && !st.refreshing && !inDialog && e.touches.length === 1 ? e.touches[0].clientY : null
    }
    const onMove = (e: TouchEvent) => {
      if (st.startY === null) return
      const d = e.touches[0].clientY - st.startY
      if (d <= 0 || window.scrollY > 0) {
        // Scrolling up/normally: hand the gesture back to the page.
        st.startY = null
        setDragging(false)
        return set(0)
      }
      if (e.cancelable) e.preventDefault() // stop the page bouncing while we pull
      setDragging(true)
      set(Math.min(MAX, d * 0.5))
    }
    const onEnd = async () => {
      if (st.startY === null) return
      st.startY = null
      setDragging(false)
      if (st.pull < THRESHOLD) return set(0)
      st.refreshing = true
      setRefreshing(true)
      set(THRESHOLD)
      try {
        await Promise.all([st.onRefresh(), new Promise((r) => setTimeout(r, MIN_SPIN))])
      } catch {
        /* the page shows its own error */
      } finally {
        st.refreshing = false
        setRefreshing(false)
        set(0)
      }
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onEnd)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onEnd)
    }
  }, [])

  const progress = Math.min(1, pull / THRESHOLD)
  const ease = dragging ? 'none' : 'transform 280ms cubic-bezier(.34,1.56,.64,1), opacity 200ms ease'
  return (
    <>
      <p role="status" className="sr-only">{refreshing ? 'Refreshing…' : ''}</p>
      <div
        aria-hidden="true"
        style={{
          position: 'fixed', left: '50%', top: 'calc(env(safe-area-inset-top, 0px) + 10px)', zIndex: 20, width: 44, height: 44,
          marginLeft: -22, borderRadius: '50%', background: progress >= 1 ? '#FFE14D' : '#FFFFFF', border: '2.5px solid #1A1A1A',
          boxShadow: '3px 3px 0 #1A1A1A', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: `translateY(${pull - 64}px)`, opacity: pull > 4 ? 1 : 0, transition: ease, pointerEvents: 'none',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: refreshing ? undefined : `rotate(${progress * 270}deg)`, animation: refreshing ? 'ptr-spin 0.8s linear infinite' : undefined }}>
          <path d="M20 12a8 8 0 1 1-2.34-5.66" />
          <path d="M20 4v5h-5" />
        </svg>
      </div>
      <div style={{ transform: pull ? `translateY(${pull}px)` : undefined, transition: ease }}>{children}</div>
    </>
  )
}
