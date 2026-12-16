import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { syncPush } from '../lib/push'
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
  const memberUid = profile ? user?.uid : undefined
  // Tokens can rotate; re-save this device's one on each start (only if notifications are already allowed).
  useEffect(() => {
    if (memberUid) syncPush(memberUid)
  }, [memberUid])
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

