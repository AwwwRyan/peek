/** A shimmering placeholder block. Decorative: the loading region itself carries aria-busy and a text status. */
export default function Skeleton({ w = '100%', h = 14, r = 8, style }: { w?: number | string; h?: number | string; r?: number; style?: React.CSSProperties }) {
  return <span aria-hidden="true" className="skeleton" style={{ width: w, height: h, borderRadius: r, flexShrink: 0, ...style }} />
}

/** Placeholder for a person row (avatar, name, username, button), as in the friends lists. */
export function RowSkeleton({ last = false, button = true }: { last?: boolean; button?: boolean }) {
  return (
    <li aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: last ? 0 : '2px solid #EFE8D6' }}>
      <Skeleton w={40} h={40} r={20} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Skeleton w="45%" h={14} />
        <Skeleton w="30%" h={11} />
      </div>
      {button && <Skeleton w={64} h={44} r={14} />}
    </li>
  )
}
