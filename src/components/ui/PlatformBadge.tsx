import { Crown } from 'lucide-react'
import { cn } from '../../lib/format'
import { PLATFORM } from '../../lib/platform'
import type { DataSource, PlatformId } from '../../types/game'

/** Roblox logosunu taklit etmeyen, eğik kare biçimli sade işaret */
export function RobloxMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" transform="rotate(15 8 8)" fill="currentColor" />
      <rect x="6.5" y="6.5" width="3" height="3" transform="rotate(15 8 8)" fill="#09090B" />
    </svg>
  )
}

/** Steam logosunu taklit etmeyen, buhar dalgası biçimli sade işaret */
export function SteamMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M3 11c2-1 2-3 4-3s2 2 4 1" />
      <path d="M3 6.5c2-1 2-3 4-3s2 2 4 1" opacity=".6" />
      <circle cx="12.5" cy="11.5" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function PlatformIcon({ platform, className }: { platform: PlatformId; className?: string }) {
  return platform === 'roblox' ? <RobloxMark className={className} /> : <SteamMark className={className} />
}

export function PlatformBadge({ platform, source, className }: { platform: PlatformId; source?: DataSource; className?: string }) {
  if (source === 'studio') {
    return (
      <span className={cn('inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-200', className)}>
        <Crown className="size-3" /> Stüdyom
      </span>
    )
  }
  const p = PLATFORM[platform]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium', p.chip, className)}>
      <PlatformIcon platform={platform} className="size-3" />
      {p.label}
    </span>
  )
}
