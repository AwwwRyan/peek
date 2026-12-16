// Draws a source into a canvas no larger than maxEdge and encodes WebP (JPEG where WebP encoding is unsupported, e.g. older Safari),
// stepping quality down until the blob is under maxBytes.
export async function encode(
  source: CanvasImageSource,
  sw: number,
  sh: number,
  { maxEdge = 1440, maxBytes = 300_000, crop }: { maxEdge?: number; maxBytes?: number; crop?: { x: number; y: number; w: number; h: number } } = {},
): Promise<Blob> {
  const c = crop ?? { x: 0, y: 0, w: sw, h: sh }
  const scale = Math.min(1, maxEdge / Math.max(c.w, c.h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(c.w * scale)
  canvas.height = Math.round(c.h * scale)
  canvas.getContext('2d')!.drawImage(source, c.x, c.y, c.w, c.h, 0, 0, canvas.width, canvas.height)
  let blob: Blob | null = null
  for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
    blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', q))
    if (blob && blob.type !== 'image/webp') blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q))
    if (blob && blob.size <= maxBytes) return blob
  }
  if (!blob) throw new Error('Could not encode image')
  return blob
}

/** Centered square crop rectangle for a w×h source. */
export const centerSquare = (w: number, h: number) => {
  const s = Math.min(w, h)
  return { x: (w - s) / 2, y: (h - s) / 2, w: s, h: s }
}
