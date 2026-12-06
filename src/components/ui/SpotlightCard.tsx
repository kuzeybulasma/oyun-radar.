import { motion, useMotionTemplate, useMotionValue, type HTMLMotionProps } from 'framer-motion'
import type { MouseEvent, ReactNode } from 'react'
import { cn } from '../../lib/format'

interface Props extends HTMLMotionProps<'div'> {
  children: ReactNode
  className?: string
  /** Parlama rengi (rgba) */
  glow?: string
  interactive?: boolean
}

/**
 * Buzlu cam kart. Fare üzerindeyken kenarlıkta imleci takip eden neon parlama,
 * içeride de çok hafif bir ışık halkası çizer.
 */
export function SpotlightCard({ children, className, glow = 'rgba(139,92,246,0.55)', interactive = false, ...rest }: Props) {
  const x = useMotionValue(-400)
  const y = useMotionValue(-400)
  const border = useMotionTemplate`radial-gradient(260px circle at ${x}px ${y}px, ${glow}, transparent 70%)`
  const inner = useMotionTemplate`radial-gradient(420px circle at ${x}px ${y}px, rgba(255,255,255,0.06), transparent 65%)`

  function onMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    x.set(e.clientX - r.left)
    y.set(e.clientY - r.top)
  }
  function onLeave() {
    x.set(-400)
    y.set(-400)
  }

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      whileHover={interactive ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className={cn(
        'group relative rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-md',
        'shadow-[0_1px_0_0_rgba(255,255,255,0.06)_inset,0_20px_60px_-30px_rgba(0,0,0,0.8)]',
        className,
      )}
      {...rest}
    >
      {/* Kenarlık parlaması: maske ile yalnızca 1px çerçeve görünür */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: border,
          padding: 1,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: inner }}
      />
      <div className="relative h-full">{children}</div>
    </motion.div>
  )
}
