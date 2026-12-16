import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { clearProfileCache } from '../data/friends'
import type { Profile } from '../data/users'
import { auth, db } from '../lib/firebase'

type Session = { user: User | null; profile: Profile | null; loading: boolean }
const Ctx = createContext<Session>({ user: null, profile: null, loading: true })
export const useSession = () => useContext(Ctx)

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [s, set] = useState<Session>({ user: null, profile: null, loading: true })
  useEffect(() => {
    let unsubProfile = () => {}
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      unsubProfile()
      clearProfileCache()
      if (!user) return set({ user: null, profile: null, loading: false })
      set({ user, profile: null, loading: true })
      // One listener on the user's own doc, so the app reacts as soon as onboarding writes it.
      unsubProfile = onSnapshot(
        doc(db, 'users', user.uid),
        (snap) => set({ user, profile: snap.exists() ? (snap.data() as Profile) : null, loading: false }),
        () => set({ user, profile: null, loading: false }),
      )
    })
    return () => {
      unsubAuth()
      unsubProfile()
    }
  }, [])
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>
}
