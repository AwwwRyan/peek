/** The sticker on/off switch from the settings design. 52×30 visible; the button itself is 44px tall to tap. */
export default function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      style={{ height: 44, padding: 0, background: 'none', border: 0, flexShrink: 0, display: 'flex', alignItems: 'center', opacity: disabled ? 0.5 : 1 }}>
      <span aria-hidden="true" style={{ width: 52, height: 30, boxSizing: 'border-box', borderRadius: 999, border: '2.5px solid #1A1A1A', background: on ? '#3D5AFE' : '#E4DED0', position: 'relative', transition: 'background 250ms ease' }}>
        <span style={{ position: 'absolute', top: 2, left: on ? 24 : 2, width: 21, height: 21, borderRadius: '50%', background: '#FFFFFF', border: '2px solid #1A1A1A', boxSizing: 'border-box', transition: 'left 350ms cubic-bezier(.34,1.56,.64,1)' }} />
      </span>
    </button>
  )
}
