import {
  Boxes,
  Castle,
  CloudLightning,
  Orbit,
  Pizza,
  Shield,
  Ship,
  Sword,
  Target,
  TowerControl,
  Tractor,
  Crosshair,
  DoorOpen,
  Gamepad2,
  Gem,
  House,
  PawPrint,
  SearchCheck,
  Shirt,
  Siren,
  Sprout,
  Swords,
  Tent,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../lib/format'
import type { CoverTheme } from '../../types/game'

const themes: Record<CoverTheme, { from: string; to: string; accent: string; Icon: LucideIcon }> = {
  garden: { from: '#14532d', to: '#65a30d', accent: '#fde047', Icon: Sprout },
  pirate: { from: '#0c4a6e', to: '#0891b2', accent: '#fbbf24', Icon: Swords },
  town: { from: '#1e3a8a', to: '#38bdf8', accent: '#f9a8d4', Icon: House },
  pets: { from: '#831843', to: '#f472b6', accent: '#fde68a', Icon: PawPrint },
  fashion: { from: '#581c87', to: '#e879f9', accent: '#fdf4ff', Icon: Shirt },
  gems: { from: '#164e63', to: '#22d3ee', accent: '#a5f3fc', Icon: Gem },
  mystery: { from: '#1e1b4b', to: '#6d28d9', accent: '#fca5a5', Icon: SearchCheck },
  tower: { from: '#7f1d1d', to: '#f97316', accent: '#fef08a', Icon: Castle },
  doors: { from: '#1c1917', to: '#78350f', accent: '#fcd34d', Icon: DoorOpen },
  forest: { from: '#022c22', to: '#166534', accent: '#fb923c', Icon: Tent },
  heist: { from: '#172554', to: '#dc2626', accent: '#93c5fd', Icon: Siren },
  arena: { from: '#3b0764', to: '#06b6d4', accent: '#a7f3d0', Icon: Crosshair },
  boat: { from: '#0c4a6e', to: '#0ea5e9', accent: '#fde68a', Icon: Ship },
  pizza: { from: '#7c2d12', to: '#f59e0b', accent: '#fef3c7', Icon: Pizza },
  storm: { from: '#1e293b', to: '#6366f1', accent: '#fde047', Icon: CloudLightning },
  shooter: { from: '#0f172a', to: '#ea580c', accent: '#fdba74', Icon: Target },
  strategy: { from: '#450a0a', to: '#b91c1c', accent: '#fecaca', Icon: TowerControl },
  rpg: { from: '#1c1917', to: '#a16207', accent: '#fde68a', Icon: Sword },
  sandbox: { from: '#14532d', to: '#a16207', accent: '#bbf7d0', Icon: Boxes },
  space: { from: '#020617', to: '#1d4ed8', accent: '#fde047', Icon: Orbit },
  farm: { from: '#365314', to: '#84cc16', accent: '#fef9c3', Icon: Tractor },
  hero: { from: '#312e81', to: '#db2777', accent: '#fbcfe8', Icon: Shield },
  generic: { from: '#27272a', to: '#8b5cf6', accent: '#06b6d4', Icon: Gamepad2 },
}

interface Props {
  cover: CoverTheme
  name: string
  iconUrl?: string
  className?: string
}

/**
 * Oyun ikonu. Canlı API ikon adresi verdiyse onu gösterir; yoksa (ya da yüklenemezse)
 * oyunun türünden türetilmiş özgün bir kapak çizer.
 */
export function GameCover({ cover, name, iconUrl, className }: Props) {
  const [failed, setFailed] = useState(false)
  const t = themes[cover] ?? themes.generic
  const initials = name.replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

  if (iconUrl && !failed) {
    return (
      <img
        src={iconUrl}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn('aspect-square shrink-0 rounded-2xl object-cover ring-1 ring-white/10', className)}
      />
    )
  }

  const id = `g-${cover}`
  return (
    <div className={cn('relative aspect-square shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/10', className)} aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={t.from} />
            <stop offset="1" stopColor={t.to} />
          </linearGradient>
          <radialGradient id={`${id}-l`} cx="0.75" cy="0.2" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${id})`} />
        {/* Bloklu zemin: oyun dünyası hissi veren izometrik küpler */}
        <g opacity="0.35">
          <path d="M0 78 L22 66 L44 78 L22 90 Z" fill={t.accent} />
          <path d="M44 86 L66 74 L88 86 L66 98 Z" fill="#000" opacity="0.5" />
          <path d="M60 70 L78 60 L96 70 L78 80 Z" fill={t.accent} opacity="0.6" />
        </g>
        <rect width="100" height="100" fill={`url(#${id}-l)`} />
      </svg>
      <t.Icon className="absolute left-1/2 top-[44%] size-[46%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]" color="#fff" strokeWidth={1.6} />
      <span className="absolute bottom-1.5 right-2 text-[10px] font-bold tracking-wide text-white/80">{initials}</span>
    </div>
  )
}
