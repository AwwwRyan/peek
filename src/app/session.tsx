import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { clearProfileCache } from '../data/friends'
import type { Card, Private, Profile } from '../data/users'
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
      // Listen to both halves of your own profile, so the app reacts as soon as onboarding writes them.
      // Undefined = not heard yet; null = doesn't exist (or can't be read).
      let card: Card | null | undefined
      let priv: Private | null | undefined
      const update = () => {
        if (card === undefined || priv === undefined) return
        set({ user, profile: card && priv ? { ...card, ...priv } : null, loading: false })
      }
      const subs = [
        onSnapshot(doc(db, 'profiles', user.uid), (d) => ((card = d.exists() ? (d.data() as Card) : null), update()), () => ((card = null), update())),
        onSnapshot(doc(db, 'users', user.uid), (d) => ((priv = d.exists() ? (d.data() as Private) : null), update()), () => ((priv = null), update())),
      ]
      unsubProfile = () => subs.forEach((u) => u())
    })
    return () => {
      unsubAuth()
      unsubProfile()
    }
  }, [])
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>
}
