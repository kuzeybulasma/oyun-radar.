import { motion } from 'framer-motion'
import { Eye, MessageSquare, Rocket, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn, fmtCompact, fmtFull, fmtHour, fmtPct, fmtRatio } from '../lib/format'
import { PLATFORM } from '../lib/platform'
import { likeRatio } from '../services/multiPlatformApi'
import type { PlatformId } from '../types/game'
import { cardVariants } from './GameCard'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { PlatformBadge, PlatformIcon } from './ui/PlatformBadge'
import { Skeleton } from './ui/Skeleton'
import { SpotlightCard } from './ui/SpotlightCard'

const SHARE_COLORS = ['#8B5CF6', '#38BDF8', '#10B981', '#F59E0B', '#F43F5E', '#64748B']

type Scope = 'tumu' | PlatformId

interface Props {
  games: GameWithStats[]
  loading: boolean
  scope: Scope
  onOpen: (g: GameWithStats) => void
}

/** Son 24 saatin saatlik toplamları; platform bazında ayrı seriler */
function sum24(games: GameWithStats[]) {
  const len = 25
  return Array.from({ length: len }, (_, i) => {
    const row = { t: 0, roblox: 0, steam: 0, total: 0 }
    for (const g of games) {
      const p = g.history[g.history.length - len + i]
      if (!p) continue
      row.t = p.t
      row[g.platform] += p.playing
      row.total += p.playing
    }
    return row
  })
}

export function OverviewBento({ games, loading, scope, onOpen }: Props) {
  const data = useMemo(() => sum24(games), [games])
  const total = games.reduce((s, g) => s + g.playing, 0)
  const rising = [...games].sort((a, b) => b.change - a.change)[0]
  const loved = [...games].sort((a, b) => likeRatio(b) - likeRatio(a))[0]
  const robloxGames = games.filter((g) => g.platform === 'roblox')
  const steamGames = games.filter((g) => g.platform === 'steam')
  const robloxTotal = robloxGames.reduce((s, g) => s + g.playing, 0)
  const steamTotal = steamGames.reduce((s, g) => s + g.playing, 0)
  const first = data[0]?.total ?? 0
  const totalChange = first ? (((data[data.length - 1]?.total ?? 0) - first) / first) * 100 : 0

  const share = useMemo(() => {
    const sorted = [...games].sort((a, b) => b.playing - a.playing)
    const top = sorted.slice(0, 5).map((g) => ({ name: g.name, value: g.playing, platform: g.platform as PlatformId | null }))
    const rest = sorted.slice(5).reduce((s, g) => s + g.playing, 0)
    if (rest > 0) top.push({ name: 'Diğerleri', value: rest, platform: null })
    return top
  }, [games])

  const accent = scope === 'steam' ? PLATFORM.steam.primary : scope === 'roblox' ? PLATFORM.roblox.primary : '#10B981'
  const glow = scope === 'steam' ? PLATFORM.steam.glow : scope === 'roblox' ? PLATFORM.roblox.glow : 'rgba(16,185,129,0.5)'

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4" aria-busy aria-label="Özet yükleniyor">
        <Skeleton className="h-[320px] rounded-3xl md:col-span-2 md:row-span-2 md:h-auto" />
        <Skeleton className="h-36 rounded-3xl md:col-span-2" />
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl md:col-span-3" />
        <Skeleton className="h-36 rounded-3xl" />
      </div>
    )
  }
  if (!games.length) return null

  const compare = scope === 'tumu' && robloxGames.length > 0 && steamGames.length > 0

  return (
    <motion.div className="grid grid-cols-1 gap-4 md:grid-cols-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
      {/* Büyük kart: toplam anlık oyuncu + 24 saat (Tümü'nde platform kıyası) */}
      <motion.div variants={cardVariants} className="md:col-span-2 md:row-span-2">
        <SpotlightCard className="h-full overflow-hidden" glow={glow}>
          <div className="flex h-full min-h-[330px] flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-zinc-300">
                <LiveDot /> {compare ? 'Platform kıyası · toplam anlık oyuncu' : 'Listedeki toplam anlık oyuncu'}
              </p>
              <span className={cn('whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold', totalChange >= 0 ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300')}>
                {fmtPct(totalChange)} · 24s
              </span>
            </div>
            <AnimatedNumber value={total} duration={1.8} className="mt-3 block text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-none tracking-tight text-white" />
            {compare ? (
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <span className="flex items-center gap-1.5 text-rose-200">
                  <PlatformIcon platform="roblox" className="size-3.5 text-rose-400" /> Roblox <b className="font-semibold text-white">{fmtCompact(robloxTotal)}</b>
                </span>
                <span className="flex items-center gap-1.5 text-sky-200">
                  <PlatformIcon platform="steam" className="size-3.5 text-sky-400" /> Steam <b className="font-semibold text-white">{fmtCompact(steamTotal)}</b>
                </span>
              </div>
            ) : (
              <p className="mt-2 text-sm text-zinc-400">{games.length} oyun izleniyor</p>
            )}
            <div className="-mx-2 mt-4 min-h-[150px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                  <defs>
                    <linearGradient id="ov-total" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={accent} stopOpacity={0.45} />
                      <stop offset="100%" stopColor={accent} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ov-roblox" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F43F5E" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ov-steam" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#1D4ED8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="t" tickFormatter={fmtHour} tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={40} />
                  <YAxis hide domain={compare ? [0, 'dataMax'] : [(m: number) => Math.floor(m * 0.9), 'dataMax']} />
                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.2)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null
                      const row = payload[0].payload as { t: number; roblox: number; steam: number; total: number }
                      return (
                        <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
                          <p className="text-zinc-400">{fmtHour(row.t)}</p>
                          {compare ? (
                            <>
                              <p className="mt-0.5 text-rose-200">Roblox: <b className="text-white">{fmtFull(row.roblox)}</b></p>
                              <p className="text-sky-200">Steam: <b className="text-white">{fmtFull(row.steam)}</b></p>
                            </>
                          ) : (
                            <p className="mt-0.5 font-semibold text-white">{fmtFull(row.total)} oyuncu</p>
                          )}
                        </div>
                      )
                    }}
                  />
                  {compare ? (
                    <>
                      <Area type="monotone" dataKey="steam" stroke="#38BDF8" strokeWidth={2} fill="url(#ov-steam)" animationDuration={1400} />
                      <Area type="monotone" dataKey="roblox" stroke="#F43F5E" strokeWidth={2} fill="url(#ov-roblox)" animationDuration={1400} />
                    </>
                  ) : (
                    <Area type="monotone" dataKey="total" stroke={accent} strokeWidth={2} fill="url(#ov-total)" animationDuration={1400} />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </SpotlightCard>
      </motion.div>

      {rising && (
        <motion.div variants={cardVariants} className="md:col-span-2">
          <SpotlightCard interactive className="h-full cursor-pointer" glow="rgba(6,182,212,0.55)" onClick={() => onOpen(rising)}>
            <div className="flex h-full items-center gap-4 p-5">
              <GameCover cover={rising.cover} name={rising.name} iconUrl={rising.iconUrl} className="size-16" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs text-cyan-300">
                  <Rocket className="size-3.5" /> En hızlı yükselen
                </p>
                <p className="mt-1 truncate text-lg font-semibold text-white">{rising.name}</p>
                <div className="mt-1 flex items-center gap-2 text-sm text-zinc-400">
                  <PlatformBadge platform={rising.platform} />
                  <span className="truncate">{fmtCompact(rising.playing)} oyuncu</span>
                </div>
              </div>
              <p className={cn('whitespace-nowrap text-2xl font-semibold', rising.change >= 0 ? 'text-emerald-300' : 'text-rose-300')}>{fmtPct(rising.change)}</p>
            </div>
          </SpotlightCard>
        </motion.div>
      )}

      {loved && (
        <motion.div variants={cardVariants}>
          <SpotlightCard interactive className="h-full cursor-pointer" onClick={() => onOpen(loved)}>
            <div className="flex h-full flex-col p-5">
              <p className="flex items-center gap-1.5 text-xs text-violet-300">
                <Trophy className="size-3.5" /> En yüksek beğeni
              </p>
              <p className="mt-2 truncate font-semibold text-white">{loved.name}</p>
              <p className="mt-auto pt-3 text-3xl font-semibold tracking-tight text-white">{fmtRatio(likeRatio(loved))}</p>
            </div>
          </SpotlightCard>
        </motion.div>
      )}

      <motion.div variants={cardVariants}>
        <SpotlightCard className="h-full" glow="rgba(6,182,212,0.55)">
          <div className="flex h-full flex-col gap-3 p-5">
            {robloxGames.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-xs text-rose-300">
                  <Eye className="size-3.5" /> Roblox toplam ziyaret
                </p>
                <AnimatedNumber value={robloxGames.reduce((s, g) => s + g.reach, 0)} format="compact" className="mt-1 block text-2xl font-semibold tracking-tight text-white" />
              </div>
            )}
            {steamGames.length > 0 && (
              <div className={cn(robloxGames.length > 0 && 'mt-auto')}>
                <p className="flex items-center gap-1.5 text-xs text-sky-300">
                  <MessageSquare className="size-3.5" /> Steam toplam inceleme
                </p>
                <AnimatedNumber value={steamGames.reduce((s, g) => s + g.reach, 0)} format="compact" className="mt-1 block text-2xl font-semibold tracking-tight text-white" />
              </div>
            )}
          </div>
        </SpotlightCard>
      </motion.div>

      <motion.div variants={cardVariants} className="md:col-span-3">
        <SpotlightCard className="h-full">
          <div className="p-5">
            <p className="text-sm text-zinc-300">Anlık oyuncu payı</p>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/5">
              {share.map((s, i) => (
                <motion.div
                  key={s.name}
                  initial={{ width: 0 }}
                  animate={{ width: `${(s.value / total) * 100}%` }}
                  transition={{ duration: 1, delay: 0.3 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }}
                  className="h-full border-r border-[#09090B] last:border-0"
                  title={`${s.name}: ${fmtFull(s.value)}`}
                />
              ))}
            </div>
            <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {share.map((s, i) => (
                <li key={s.name} className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }} />
                  {s.platform && <PlatformIcon platform={s.platform} className={cn('size-3 shrink-0', PLATFORM[s.platform].text)} />}
                  <span className="truncate text-zinc-300">{s.name}</span>
                  <span className="ml-auto whitespace-nowrap tabular-nums text-zinc-400">%{((s.value / total) * 100).toFixed(1).replace('.', ',')}</span>
                </li>
              ))}
            </ul>
          </div>
        </SpotlightCard>
      </motion.div>

      <motion.div variants={cardVariants}>
        <SpotlightCard className="h-full">
          <div className="flex h-full flex-col p-5">
            <p className="text-xs text-zinc-300">Platform dağılımı</p>
            <ul className="mt-3 space-y-3 text-sm">
              {(['roblox', 'steam'] as PlatformId[]).map((p) => {
                const value = p === 'roblox' ? robloxTotal : steamTotal
                const pct = total ? (value / total) * 100 : 0
                return (
                  <li key={p}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('flex items-center gap-1.5', PLATFORM[p].text)}>
                        <PlatformIcon platform={p} className="size-3.5" /> {PLATFORM[p].label}
                      </span>
                      <span className="tabular-nums text-zinc-300">%{pct.toFixed(0)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: `linear-gradient(90deg, ${PLATFORM[p].primary}, ${PLATFORM[p].secondary})` }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </SpotlightCard>
      </motion.div>
    </motion.div>
  )
}
