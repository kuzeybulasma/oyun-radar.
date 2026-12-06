import { motion } from 'framer-motion'
import {
  Award,
  BadgeCheck,
  Calendar,
  Check,
  CircleDollarSign,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Hash,
  Heart,
  MessageSquare,
  Mountain,
  Pencil,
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
import { PLATFORM, STUDIO, steamRatingText } from '../lib/platform'
import { estimateServers, likeRatio, peak24h } from '../services/multiPlatformApi'
import { cardVariants } from './GameCard'
import { TrendChart } from './TrendChart'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { DetailSkeleton } from './ui/Skeleton'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { Modal } from './ui/Modal'
import { PlatformBadge } from './ui/PlatformBadge'
import { SpotlightCard } from './ui/SpotlightCard'

interface Props {
  open: boolean
  game: GameWithStats | null
  loading: boolean
  notFound: boolean
  followed: boolean
  onClose: () => void
  onFollow: () => void
  onUnfollow: () => void
  onEditStudio?: () => void
}

export function DetailModal({ open, game, loading, notFound, followed, onClose, onFollow, onUnfollow, onEditStudio }: Props) {
  const glow = game?.source === 'studio' ? STUDIO.glow : game ? PLATFORM[game.platform].glow : undefined
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      glow={glow}
      title={game ? 'Detaylı analiz' : loading ? 'Yükleniyor…' : 'Oyun bulunamadı'}
      subtitle={game ? `${PLATFORM[game.platform].label} · ${game.name}` : undefined}
    >
      <div className="p-5 sm:p-6">
        {game ? (
          <DetailBody game={game} followed={followed} onFollow={onFollow} onUnfollow={onUnfollow} onEditStudio={onEditStudio} />
        ) : loading ? (
          <DetailSkeleton />
        ) : notFound ? (
          <div className="py-10 text-center">
            <p className="text-lg font-medium text-white">Bu oyun bulunamadı</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">Örnek veri setinde bu kimlik yok ya da canlı API bu oyunu döndürmedi. ID’yi kontrol edip yeniden dene.</p>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}

function DetailBody({ game, followed, onFollow, onUnfollow, onEditStudio }: { game: GameWithStats; followed: boolean; onFollow: () => void; onUnfollow: () => void; onEditStudio?: () => void }) {
  const p = PLATFORM[game.platform]
  const isStudio = game.source === 'studio'
  const isSteam = game.platform === 'steam'
  const ratio = likeRatio(game)
  const peak = peak24h(game.history)
  const up = game.change >= 0
  const accent = isStudio ? STUDIO.primary : p.primary

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
      <motion.header variants={cardVariants} className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative self-start">
          <div className="absolute -inset-4 rounded-[2rem] blur-2xl" style={{ background: `${accent}40` }} aria-hidden />
          <GameCover cover={game.cover} name={game.name} iconUrl={game.iconUrl} className="relative size-24 rounded-3xl" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformBadge platform={game.platform} source={game.source} />
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs text-zinc-300">{game.genre}</span>
            {game.source === 'mock' && <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-xs text-amber-200">Örnek veri</span>}
            {game.source === 'catalog' && <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-xs text-cyan-200">Katalog verisi</span>}
            {game.source === 'live' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs text-emerald-200">
                <LiveDot className="scale-75" /> Canlı
              </span>
            )}
          </div>
          <h2 className="mt-2 text-balance text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">{game.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-zinc-400">
            {game.creator}
            {game.creatorVerified && <BadgeCheck className="size-4 text-cyan-400" aria-label="Doğrulanmış" />}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isStudio ? (
            onEditStudio && (
              <button onClick={onEditStudio} className="flex h-12 items-center gap-2 rounded-xl border border-amber-400/40 px-5 font-medium text-amber-100 hover:bg-amber-400/10">
                <Pencil className="size-4" /> Düzenle
              </button>
            )
          ) : (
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
          )}
          {game.url && (
            <a
              href={game.url}
              target="_blank"
              rel="noreferrer"
              className={cn('flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-5 font-medium text-white transition hover:brightness-110', isStudio ? 'from-amber-500 to-violet-600' : p.gradient)}
              style={{ boxShadow: `0 0 30px -8px ${accent}` }}
            >
              <Gamepad2 className="size-4" /> {isSteam ? 'Steam’de aç' : 'Roblox’ta oyna'} <ExternalLink className="size-3.5 opacity-70" />
            </a>
          )}
        </div>
      </motion.header>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
          foot={<>Şu an zirvenin %{peak ? Math.round((game.playing / peak) * 100) : 0}’i</>}
        />
        {isSteam ? (
          <>
            <Kpi Icon={MessageSquare} label="Toplam inceleme" accent="text-sky-300" glow={p.glow} value={<AnimatedNumber value={game.reach} />} foot={<>{steamRatingText(ratio, game.reach)}</>} />
            <Kpi
              Icon={CircleDollarSign}
              label="Fiyat"
              accent="text-blue-300"
              glow={p.glow}
              value={<span>{game.price ?? '—'}</span>}
              foot={<>{game.metacritic ? `Metacritic ${game.metacritic}` : 'Metacritic puanı yok'}</>}
            />
          </>
        ) : (
          <>
            <Kpi Icon={Heart} label="Favoriler" accent="text-pink-300" glow="rgba(236,72,153,0.5)" value={<AnimatedNumber value={game.favorites ?? 0} />} foot={<>{fmtFull(game.reach)} ziyaret</>} />
            <Kpi
              Icon={Server}
              label="Tahmini aktif sunucu"
              accent="text-violet-300"
              value={<AnimatedNumber value={estimateServers(game)} />}
              foot={<>Sunucu başına en fazla {game.maxPlayers ?? '—'} oyuncu</>}
            />
          </>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <motion.div variants={cardVariants} className="xl:col-span-2">
          <SpotlightCard className="h-full" glow={isStudio ? STUDIO.glow : p.glow}>
            <TrendChart points={game.history} recorded={game.recorded} live={game.source === 'live'} accent={isStudio ? ['#F59E0B', '#8B5CF6'] : [p.primary, p.secondary]} />
          </SpotlightCard>
        </motion.div>

        <motion.div variants={cardVariants} className="flex flex-col gap-4">
          <SpotlightCard glow="rgba(16,185,129,0.45)">
            <div className="p-5">
              <h3 className="font-semibold text-white">{isSteam ? 'İnceleme dağılımı' : 'Beğeni dağılımı'}</h3>
              <p className="mt-3 text-4xl font-semibold tracking-tight text-white">{fmtRatio(ratio)}</p>
              {isSteam && <p className="mt-1 text-sm text-sky-300">{steamRatingText(ratio, game.reach)}</p>}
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
                {isSteam ? (
                  <>
                    <Row Icon={Calendar} label="Çıkış tarihi" value={game.releaseText ?? (game.created ? fmtDate(game.created) : '—')} />
                    {game.metacritic !== undefined && <Row Icon={Award} label="Metacritic" value={String(game.metacritic)} />}
                    <CopyRow label="App ID" value={String(game.externalId)} />
                  </>
                ) : (
                  <>
                    <Row Icon={Users} label="Toplam ziyaret" value={fmtFull(game.reach)} />
                    {game.created && <Row Icon={Calendar} label="Oluşturulma" value={fmtDate(game.created)} />}
                    {game.updated && <Row Icon={Clock} label="Son güncelleme" value={`${fmtDate(game.updated)} · ${timeAgo(game.updated)}`} />}
                    {game.externalId > 0 && <CopyRow label="Universe ID" value={String(game.externalId)} />}
                    {game.placeId && <CopyRow label="Place ID" value={String(game.placeId)} />}
                  </>
                )}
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
              <p className="mt-2 line-clamp-6 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-zinc-300">{game.description}</p>
            </div>
          </SpotlightCard>
        </motion.div>
      )}
    </motion.div>
  )
}

function Kpi({ Icon, label, value, foot, accent, glow, badge }: { Icon: LucideIcon; label: string; value: ReactNode; foot: ReactNode; accent: string; glow?: string; badge?: ReactNode }) {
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
          <div className="mt-3 text-[clamp(1.35rem,3.4vw,2.1rem)] font-semibold leading-none tracking-tight text-white">{value}</div>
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
        <button onClick={copy} className="flex h-9 items-center gap-2 rounded-lg px-2 font-mono text-[13px] text-zinc-100 hover:bg-white/5" aria-label={`${label} kopyala`}>
          {value}
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5 text-zinc-500" />}
        </button>
      </dd>
    </div>
  )
}
