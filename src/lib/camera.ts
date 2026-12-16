export type CameraProblem = 'https' | 'denied' | 'none' | 'busy'

export function cameraProblem(e: unknown): CameraProblem {
  const name = (e as { name?: string })?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'none'
  return 'busy'
}

/** Throws a CameraProblem string when the camera can't be opened at all. */
export async function openCamera(facingMode: 'user' | 'environment'): Promise<MediaStream> {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw 'https' satisfies CameraProblem
  try {
    return await navigator.mediaDevices.getUserMedia({ video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
  } catch (e) {
    throw cameraProblem(e)
  }
}

export const stopStream = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop())

export const problemText: Record<CameraProblem, string> = {
  https: 'The camera only works over a secure (https) connection.',
  denied: 'Camera access is turned off. Allow it for this site in your browser settings, then try again.',
  none: 'We couldn’t find a camera on this device.',
  busy: 'The camera is busy or unavailable. Close other apps using it and try again.',
}

/**
 * Tries to run both cameras at once (works on some Android phones). Returns the second stream only if
 * both stay live and really are different cameras; iOS Safari kills the first stream, so we fall back.
 */
export async function openBoth(): Promise<{ back: MediaStream; front: MediaStream | null }> {
  const back = await openCamera('environment')
  let front: MediaStream | null = null
  try {
    front = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
    await new Promise((r) => setTimeout(r, 300))
    const [b] = back.getVideoTracks()
    const [f] = front.getVideoTracks()
    const ok = b.readyState === 'live' && !b.muted && f.readyState === 'live' && b.getSettings().deviceId !== f.getSettings().deviceId
    if (!ok) throw new Error('single camera at a time')
    return { back, front }
  } catch {
    stopStream(front)
    // The first stream may have been killed by the attempt; reopen it if so.
    if (back.getVideoTracks()[0]?.readyState !== 'live') {
      stopStream(back)
      return { back: await openCamera('environment'), front: null }
    }
    return { back, front: null }
  }
}

/** Resolves once the video element is showing frames from its current stream. */
export const playing = (v: HTMLVideoElement) =>
  new Promise<void>((resolve) => {
    if (v.readyState >= 2 && v.videoWidth) return resolve()
    v.addEventListener('loadeddata', () => resolve(), { once: true })
  })

/** Turns the back camera's torch on/off where the browser supports it (Android Chrome). Returns false if not. */
export async function setTorch(stream: MediaStream | null, on: boolean): Promise<boolean> {
  const track = stream?.getVideoTracks()[0]
  const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined
  if (!track || !caps?.torch) return false
  await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }).catch(() => {})
  return true
}
