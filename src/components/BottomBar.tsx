import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'

const spring = { type: 'spring', stiffness: 380, damping: 20 } as const

function Tab({ to, label, active, children }: { to: string; label: string; active: boolean; children: (color: string) => React.ReactNode }) {
  return (
    <Link to={to} aria-label={label} aria-current={active ? 'page' : undefined} className="relative flex h-12 w-12 items-center justify-center justify-self-center">
      {active && <motion.span layoutId="pill" transition={spring} aria-hidden className="absolute inset-0 rounded-2xl bg-sunny" />}
      <motion.span className="relative flex" animate={{ scale: active ? 1.12 : 1, rotate: active ? -6 : 0 }} transition={spring}>
        {children(active ? '#1A1A1A' : '#FFFFFF')}
      </motion.span>
    </Link>
  )
}

export default function BottomBar({ accent = '#FF4F8B' }: { accent?: string }) {
  const { pathname } = useLocation()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-10">
      <nav aria-label="Main" className="pointer-events-auto grid h-[76px] w-full max-w-[358px] grid-cols-3 items-center rounded-[28px] bg-ink">
        <Tab to="/" label="Feed" active={pathname === '/'}>
          {(c) => (
            <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 14l4-4 5 5 3-3 4 4" /></svg>
          )}
        </Tab>
        <Link to="/camera" aria-label="Take a Peek" className="-mt-10 flex h-[72px] w-[72px] items-center justify-center justify-self-center rounded-full border-4 border-ink shadow-[0_0_0_5px_#FFFBEF]" style={{ background: accent }}>
          <svg aria-hidden width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
        </Link>
        <Tab to="/friends" label="Friends" active={pathname === '/friends'}>
          {(c) => (
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5a5 5 0 0 1 4.5 5" /></svg>
          )}
        </Tab>
      </nav>
    </div>
  )
}
