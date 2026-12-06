import { animate, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { fmtCompact, fmtFull } from '../../lib/format'

interface Props {
  value: number
  format?: 'full' | 'compact'
  duration?: number
  className?: string
}

/**
 * İlk görünüşte 0'dan hedefe akan sayaç. Değer sonradan değişirse (canlı güncelleme)
 * eski değerden yeniye yumuşakça geçer. DOM'a doğrudan yazar; her karede React render'ı tetiklemez.
 */
export function AnimatedNumber({ value, format = 'full', duration = 1.4, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const current = useRef(0)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduce = useReducedMotion()
  const fmt = format === 'compact' ? fmtCompact : fmtFull

  useEffect(() => {
    const el = ref.current
    if (!el || !inView) return
    if (reduce) {
      current.current = value
      el.textContent = fmt(value)
      return
    }
    const first = current.current === 0
    const controls = animate(current.current, value, {
      duration: first ? duration : 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(v) {
        current.current = v
        el.textContent = fmt(v)
      },
    })
    return () => controls.stop()
  }, [value, inView, reduce, duration, fmt])

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {fmt(0)}
    </span>
  )
}
