import { cn } from '../../lib/format'

/** Nefes alan yeşil "canlı" noktası */
export function LiveDot({ className, color = 'bg-emerald-400' }: { className?: string; color?: string }) {
  return (
    <span className={cn('relative inline-flex size-2.5 shrink-0', className)} aria-hidden>
      <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', color)} />
      <span className={cn('relative inline-flex size-2.5 rounded-full shadow-[0_0_10px_2px_rgba(16,185,129,0.6)]', color)} />
    </span>
  )
}
