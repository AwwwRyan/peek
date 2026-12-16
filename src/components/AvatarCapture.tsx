import { useEffect, useRef, useState } from 'react'
import { openCamera, problemText, stopStream, type CameraProblem } from '../lib/camera'
import { centerSquare, encode } from '../lib/image'

/** Full-screen selfie capture, cropped to a centred square (shown as a circle). */
export default function AvatarCapture({ onDone, onCancel }: { onDone: (b: Blob) => void; onCancel: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const shutter = useRef<HTMLButtonElement>(null)
  const [problem, setProblem] = useState<CameraProblem | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false
    openCamera('user').then(
      (s) => {
        if (cancelled) return stopStream(s)
        stream = s
        video.current!.srcObject = s
      },
      (p: CameraProblem) => !cancelled && setProblem(p),
    )
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    addEventListener('keydown', esc)
    shutter.current?.focus()
    return () => {
      cancelled = true
      stopStream(stream)
      removeEventListener('keydown', esc)
    }
  }, [onCancel])

  const take = async () => {
    const v = video.current!
    onDone(await encode(v, v.videoWidth, v.videoHeight, { maxEdge: 512, maxBytes: 150_000, crop: centerSquare(v.videoWidth, v.videoHeight) }))
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Take a profile photo" style={{ position: 'fixed', inset: 0, zIndex: 50, background: '#1A1A1A', color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24 }}>
      {problem ? (
        <p role="alert" style={{ maxWidth: 300, textAlign: 'center', fontSize: 16, lineHeight: 1.45 }}>{problemText[problem]}</p>
      ) : (
        <div style={{ width: 280, height: 280, borderRadius: '50%', overflow: 'hidden', border: '4px solid #FFFFFF', boxShadow: '0 0 0 4px #FF4F8B', background: '#2E2E2E' }}>
          <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <button type="button" onClick={onCancel} style={{ minWidth: 88, height: 48, borderRadius: 14, background: '#2E2E2E', color: '#FFFFFF', border: '2px solid #5A5A5A', fontWeight: 700 }}>
          {problem ? 'Skip for now' : 'Cancel'}
        </button>
        {!problem && (
          <button ref={shutter} type="button" aria-label="Take photo" disabled={!ready} onClick={take} style={{ width: 76, height: 76, borderRadius: '50%', background: '#FFE14D', border: '5px solid #FFFFFF', boxShadow: '0 0 0 4px #FF4F8B', opacity: ready ? 1 : 0.5 }} />
        )}
      </div>
    </div>
  )
}
