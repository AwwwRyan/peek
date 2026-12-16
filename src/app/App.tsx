import { AnimatePresence, motion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation, useOutlet } from 'react-router-dom'
import BottomBar from '../components/BottomBar'
import Camera from '../screens/Camera'
import Compose from '../screens/Compose'
import Feed from '../screens/Feed'
import Friends from '../screens/Friends'
import Profile from '../screens/Profile'
import Settings from '../screens/Settings'
import SignIn from '../screens/SignIn'
import FinishSignIn from '../screens/FinishSignIn'
import Onboarding from '../screens/Onboarding'
import { Invite, RequireGuest, RequireMember, RequireNewUser } from './gates'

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
      <Routes>
        <Route path="/i/:username" element={<Invite />} />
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
          <Route path="/camera" element={slideUp(<Camera />)} />
          <Route path="/send" element={<Compose />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
