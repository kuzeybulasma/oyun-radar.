import { motion } from 'framer-motion'
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Hash,
  Heart,
  Mountain,
  Plus,
  Server,
  ThumbsDown,
  ThumbsUp,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn, fmtDate, fmtFull, fmtPct, fmtRatio, timeAgo } from '../lib/format'
import { estimateServers, likeRatio, peak24h, robloxGameUrl } from '../services/gameApi'
import { cardVariants } from './GameCard'
import { TrendChart } from './TrendChart'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { SpotlightCard } from './ui/SpotlightCard'

interface Props {
  game: GameWithStats
  followed: boolean
  onBack: () => void
  onFollow: () => void
  onUnfollow: () => void
}

export function GameDetail({ game, followed, onBack, onFollow, onUnfollow }: Props) {
  const ratio = likeRatio(game)
  const peak = peak24h(game.history)
  const servers = estimateServers(game)
  const up = game.change >= 0

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07 } } }}>
      <motion.button
        variants={cardVariants}
        onClick={onBack}
        className="flex h-11 items-center gap-2 rounded-xl pr-4 text-sm text-zinc-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="size-4" /> Panele dön
      </motion.button>

      {/* Başlık */}
      <motion.header variants={cardVariants} className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="relative">
          <div className="absolute -inset-4 rounded-[2rem] bg-violet-600/30 blur-2xl" aria-hidden />
          <GameCover cover={game.cover} name={game.name} iconUrl={game.iconUrl} className="relative size-24 rounded-3xl sm:size-28" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-xs text-cyan-200">{game.genre}</span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs text-zinc-300">Roblox</span>
            {game.source === 'mock' && (
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-xs text-amber-200">Örnek veri</span>
            )}
          </div>
          <h1 className="mt-2 text-balance text-3xl font-semibold leading-tight tracking-tight text-white sm:text-[44px]">{game.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-zinc-400">
            {game.creator}
            {game.creatorVerified && <BadgeCheck className="size-4 text-cyan-400" aria-label="Doğrulanmış" />}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={followed ? onUnfollow : onFollow}
            className={cn(
              'flex h-12 items-center gap-2 rounded-xl border px-5 font-medium transition-colors',
              followed
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300'
                : 'border-white/15 text-white hover:border-violet-400/60 hover:bg-violet-500/15',
            )}
          >
            {followed ? <Check className="size-4" /> : <Plus className="size-4" />}
            {followed ? 'Takip ediliyor' : 'Takip et'}
          </motion.button>
          <a
            href={robloxGameUrl(game)}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 font-medium text-white shadow-[0_0_30px_-6px_rgba(139,92,246,0.9)] transition hover:brightness-110"
          >
            <Gamepad2 className="size-4" /> Oyuna git <ExternalLink className="size-3.5 opacity-70" />
          </a>
        </div>
      </motion.header>

      {/* KPI kartları */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi
          Icon={Users}
          label="Anlık oyuncu"
          accent="text-emerald-300"
          glow="rgba(16,185,129,0.55)"
          badge={<LiveDot />}
          value={<AnimatedNumber value={game.playing} />}
          foot={<span className={up ? 'text-emerald-300' : 'text-rose-300'}>{fmtPct(game.change)} son 24 saat</span>}
        />
        <Kpi
          Icon={Mountain}
          label="24 saatlik zirve"
          accent="text-cyan-300"
          glow="rgba(6,182,212,0.55)"
          value={<AnimatedNumber value={peak} />}
          foot={<>Şu an zirvenin %{Math.round((game.playing / peak) * 100)}’i</>}
        />
        <Kpi
          Icon={Heart}
          label="Favoriler"
          accent="text-pink-300"
          glow="rgba(236,72,153,0.5)"
          value={<AnimatedNumber value={game.favorites} />}
          foot={<>Her {Math.max(1, Math.round(game.visits / Math.max(game.favorites, 1)))} ziyarette 1 favori</>}
        />
        <Kpi
          Icon={Server}
          label="Tahmini aktif sunucu"
          accent="text-violet-300"
          value={<AnimatedNumber value={servers} />}
          foot={<>Sunucu başına en fazla {game.maxPlayers} oyuncu</>}
        />
      </div>

      {/* Grafik + künye bento */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <motion.div variants={cardVariants} className="xl:col-span-2">
          <SpotlightCard className="h-full">
            <TrendChart points={game.history} recorded={game.recorded} live={game.source === 'live'} />
          </SpotlightCard>
        </motion.div>

        <motion.div variants={cardVariants} className="flex flex-col gap-4">
          <SpotlightCard glow="rgba(6,182,212,0.5)">
            <div className="p-5">
              <h3 className="font-semibold text-white">Beğeni dağılımı</h3>
              <p className="mt-3 text-4xl font-semibold tracking-tight text-white">{fmtRatio(ratio)}</p>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-rose-500/70">
                <motion.div
                  className="h-full rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.8)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${ratio}%` }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                />
              </div>
              <div className="mt-3 flex justify-between text-sm">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <ThumbsUp className="size-4" /> {fmtFull(game.upVotes)}
                </span>
                <span className="flex items-center gap-1.5 text-rose-300">
                  {fmtFull(game.downVotes)} <ThumbsDown className="size-4" />
                </span>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard className="flex-1">
            <div className="p-5">
              <h3 className="font-semibold text-white">Oyun künyesi</h3>
              <dl className="mt-3 divide-y divide-white/5 text-sm">
                <Row Icon={Gamepad2} label="Tür" value={game.genre} />
                <Row Icon={Users} label="Toplam ziyaret" value={fmtFull(game.visits)} />
                <Row Icon={Calendar} label="Oluşturulma" value={fmtDate(game.created)} />
                <Row Icon={Clock} label="Son güncelleme" value={`${fmtDate(game.updated)} · ${timeAgo(game.updated)}`} />
                <CopyRow label="Universe ID" value={String(game.universeId)} />
                <CopyRow label="Place ID" value={String(game.rootPlaceId)} />
              </dl>
            </div>
          </SpotlightCard>
        </motion.div>
      </div>

      {game.description && (
        <motion.div variants={cardVariants} className="mt-4">
          <SpotlightCard>
            <div className="p-5 sm:p-6">
              <h3 className="font-semibold text-white">Açıklama</h3>
              <p className="mt-2 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-zinc-300 line-clamp-6">{game.description}</p>
            </div>
          </SpotlightCard>
        </motion.div>
      )}
    </motion.div>
  )
}

function Kpi({
  Icon,
  label,
  value,
  foot,
  accent,
  glow,
  badge,
}: {
  Icon: LucideIcon
  label: string
  value: ReactNode
  foot: ReactNode
  accent: string
  glow?: string
  badge?: ReactNode
}) {
  return (
    <motion.div variants={cardVariants}>
      <SpotlightCard className="h-full" glow={glow}>
        <div className="flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className={cn('flex items-center gap-1.5 text-xs sm:text-sm', accent)}>
              <Icon className="size-4 shrink-0" /> {label}
            </p>
            {badge}
          </div>
          <div className="mt-3 text-[clamp(1.4rem,3.6vw,2.25rem)] font-semibold leading-none tracking-tight text-white">{value}</div>
          <p className="mt-auto pt-3 text-xs text-zinc-400">{foot}</p>
        </div>
      </SpotlightCard>
    </motion.div>
  )
}

function Row({ Icon, label, value }: { Icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="flex items-center gap-2 whitespace-nowrap text-zinc-400">
        <Icon className="size-4" /> {label}
      </dt>
      <dd className="text-right text-zinc-100">{value}</dd>
    </div>
  )
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <dt className="flex items-center gap-2 whitespace-nowrap text-zinc-400">
        <Hash className="size-4" /> {label}
      </dt>
      <dd>
        <button
          onClick={copy}
          className="flex h-9 items-center gap-2 rounded-lg px-2 font-mono text-[13px] text-zinc-100 hover:bg-white/5"
          aria-label={`${label} kopyala`}
        >
          {value}
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5 text-zinc-500" />}
        </button>
      </dd>
    </div>
  )
}
