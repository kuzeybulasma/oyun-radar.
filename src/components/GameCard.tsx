import { motion } from 'framer-motion'
import { BadgeCheck, Mountain, TrendingDown, TrendingUp, X } from 'lucide-react'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn, fmtCompact, fmtPct, fmtRatio } from '../lib/format'
import { PLATFORM } from '../lib/platform'
import { likeRatio, peak24h } from '../services/multiPlatformApi'
import { Sparkline } from './Sparkline'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { PlatformBadge } from './ui/PlatformBadge'
import { SpotlightCard } from './ui/SpotlightCard'

export const cardVariants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const } },
}

interface Props {
  game: GameWithStats
  rank?: number
  onOpen: () => void
  onRemove?: () => void
  compact?: boolean
}

export function GameCard({ game, rank, onOpen, onRemove, compact = false }: Props) {
  const p = PLATFORM[game.platform]
  const ratio = likeRatio(game)
  const up = game.change >= 0
  const peak = peak24h(game.history)

  return (
    <motion.div variants={cardVariants} layout="position" className="h-full">
      <SpotlightCard interactive glow={up ? 'rgba(16,185,129,0.55)' : p.glow} className="h-full cursor-pointer" onClick={onOpen}>
        <div
          role="button"
          tabIndex={0}
          aria-label={`${game.name} ayrıntıları`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onOpen()
            }
          }}
          className="flex h-full flex-col rounded-3xl p-5"
        >
          {/* Platform rengiyle ince üst ışık çizgisi */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 top-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent, ${p.primary}, transparent)` }}
          />
          <div className="flex items-start gap-4">
            <div className="relative">
              <GameCover cover={game.cover} name={game.name} iconUrl={game.iconUrl} className={compact ? 'size-14' : 'size-16'} />
              {rank !== undefined && (
                <span className="absolute -left-2 -top-2 grid size-6 place-items-center rounded-full border border-white/10 bg-zinc-950 text-[11px] font-semibold text-zinc-300">
                  {rank}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[17px] font-semibold leading-tight text-white">{game.name}</h3>
              <p className="mt-1 flex items-center gap-1 truncate text-sm text-zinc-400">
                <span className="truncate">{game.creator}</span>
                {game.creatorVerified && <BadgeCheck className="size-3.5 shrink-0 text-cyan-400" aria-label="Doğrulanmış" />}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <PlatformBadge platform={game.platform} source={game.source} />
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300">{game.genre}</span>
              </div>
            </div>
            {onRemove && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove()
                }}
                className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-xl text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-300 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                aria-label={`${game.name} takibini bırak`}
                title="Takibi bırak"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <p className="flex items-center gap-2 text-xs text-zinc-400">
                <LiveDot className="scale-[0.8]" /> Anlık oyuncu
              </p>
              <AnimatedNumber value={game.playing} className="mt-1 block text-2xl font-semibold tracking-tight text-white" />
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Mountain className="size-3.5" /> 24s zirve
              </p>
              <AnimatedNumber value={peak} className="mt-1 block text-2xl font-semibold tracking-tight text-white" />
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">{p.ratingLabel}</span>
              <span className="font-medium text-zinc-200">
                {fmtRatio(ratio)}
                <span className="ml-1.5 font-normal text-zinc-500">
                  · {fmtCompact(game.reach)} {game.platform === 'steam' ? 'inceleme' : 'ziyaret'}
                </span>
              </span>
            </div>
            <div
              className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-rose-500/70"
              role="meter"
              aria-valuenow={Math.round(ratio)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={p.ratingLabel}
            >
              <motion.div
                className="h-full rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)]"
                initial={{ width: 0 }}
                animate={{ width: `${ratio}%` }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              />
            </div>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 pt-5">
            <div
              className={cn(
                'flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-sm font-semibold',
                up ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300',
              )}
              title="Son 24 saatteki değişim"
            >
              {up ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
              {fmtPct(game.change)}
              <span className="ml-1 text-[11px] font-normal text-zinc-500">24s</span>
            </div>
            <div className="h-12 w-1/2">
              <Sparkline points={game.history.slice(-25)} positive={up} />
            </div>
          </div>
        </div>
      </SpotlightCard>
    </motion.div>
  )
}
