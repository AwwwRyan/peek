import type { Card } from '../data/users'

const colors = ['#FF4F8B', '#9EB1FF', '#FFC98F', '#5BD08A', '#8FD3FF', '#FFE14D', '#FFB3CC']
const colorFor = (uid: string) => colors[[...uid].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % colors.length]
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

/** Photo if there is one, otherwise coloured initials (as in the design). */
export default function Avatar({ uid, profile, size = 40 }: { uid: string; profile: Pick<Card, 'displayName' | 'photoURL'> | null | undefined; size?: number }) {
  return (
    <div aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', background: colorFor(uid), border: '2.5px solid #1A1A1A', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: size * 0.33, flexShrink: 0, overflow: 'hidden' }}>
      {profile?.photoURL ? <img src={profile.photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : profile ? initials(profile.displayName) : ''}
    </div>
  )
}
