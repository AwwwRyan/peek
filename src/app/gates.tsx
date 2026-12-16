import { Navigate, Outlet, useParams } from 'react-router-dom'
import { INVITER_KEY, USERNAME_RE } from '../data/users'
import { useSession } from './session'

function Splash() {
  return (
    <div aria-busy="true" style={{ minHeight: '100dvh', background: '#FFE14D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 44, letterSpacing: -1.5 }}>
      peek
    </div>
  )
}

/** Signed in and onboarded. */
export function RequireMember() {
  const { user, profile, loading } = useSession()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/signin" replace />
  if (!profile) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

/** Signed in, no profile yet. */
export function RequireNewUser() {
  const { user, profile, loading } = useSession()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/signin" replace />
  if (profile) return <Navigate to="/" replace />
  return <Outlet />
}

/** Signed out only. */
export function RequireGuest() {
  const { user, loading } = useSession()
  if (loading) return <Splash />
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}

/** /i/:username — members go straight to adding them; new people keep it for onboarding. */
export function Invite() {
  const { profile, loading } = useSession()
  const raw = useParams().username?.toLowerCase() ?? ''
  const name = USERNAME_RE.test(raw) ? raw : ''
  if (loading) return <Splash />
  if (profile) return <Navigate to={name && name !== profile.username ? `/friends?add=${name}` : '/friends'} replace />
  if (name) localStorage.setItem(INVITER_KEY, name)
  return <Navigate to="/" replace />
}
