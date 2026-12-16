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
