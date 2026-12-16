import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useOutlet } from 'react-router-dom'
import BottomBar from '../components/BottomBar'
import Feed from '../screens/Feed'
import Friends from '../screens/Friends'
import Profile from '../screens/Profile'
import { RequireGuest, RequireMember, RequireNewUser } from './gates'

// The three tabs load with the app; everything else on first visit (then from the offline cache).
const Camera = lazy(() => import('../screens/Camera'))
const Compose = lazy(() => import('../screens/Compose'))
const Settings = lazy(() => import('../screens/Settings'))
const EditProfile = lazy(() => import('../screens/EditProfile'))
const SignIn = lazy(() => import('../screens/SignIn'))
const FinishSignIn = lazy(() => import('../screens/FinishSignIn'))
const Onboarding = lazy(() => import('../screens/Onboarding'))

const ease = [0.34, 1.56, 0.64, 1] as const

// Tab pages: fade + small slide. useOutlet freezes the old page during its exit.
function TabLayout() {
  const { pathname } = useLocation()
  const outlet = useOutlet()
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
          {outlet}
        </motion.div>
      </AnimatePresence>
      <BottomBar />
    </>
  )
}

const slideUp = (el: React.ReactNode) => (
  <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.48, ease }} className="fixed inset-0 z-30 overflow-y-auto bg-ink">
    {el}
  </motion.div>
)

export default function App() {
  return (
    <div className="mx-auto min-h-dvh max-w-[430px]">
      <Suspense fallback={<div aria-busy="true" style={{ minHeight: '100dvh', background: '#FFFBEF' }} />}>
      <Routes>
        <Route path="/finish-signin" element={<FinishSignIn />} />
        <Route element={<RequireGuest />}>
          <Route path="/signin" element={<SignIn />} />
        </Route>
        <Route element={<RequireNewUser />}>
          <Route path="/onboarding" element={<Onboarding />} />
        </Route>
        <Route element={<RequireMember />}>
          <Route element={<TabLayout />}>
            <Route index element={<Feed />} />
            <Route path="friends" element={<Friends />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/profile" element={<EditProfile />} />
          <Route path="/camera" element={slideUp(<Camera />)} />
          <Route path="/send" element={<Compose />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </div>
  )
}
