import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Lets artwork of a fixed design size (`h` px tall) shrink to whatever height is left in its box, so a screen
 * fits the phone without scrolling. Returns 1 when there is room; 0 when there is too little to show it at all.
 */
export function useFit(h: number, minScale = 0.4) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const s = Math.min(1, el.clientHeight / h)
      setScale(s < minScale ? 0 : s)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [h, minScale])
  return { box, scale }
}
