import { motion } from 'framer-motion'
import { Eye, Layers, Rocket, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn, fmtCompact, fmtFull, fmtHour, fmtPct, fmtRatio } from '../lib/format'
import { likeRatio, providers } from '../services/gameApi'
import type { HistoryPoint } from '../types/game'
import { cardVariants } from './GameCard'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { Skeleton } from './ui/Skeleton'
import { SpotlightCard } from './ui/SpotlightCard'

const SHARE_COLORS = ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EC4899', '#64748B']

interface Props {
  games: GameWithStats[]
  loading: boolean
  onOpen: (g: GameWithStats) => void
}

export function OverviewBento({ games, loading, onOpen }: Props) {
  const total = games.reduce((s, g) => s + g.playing, 0)
  const visits = games.reduce((s, g) => s + g.visits, 0)
  const rising = [...games].sort((a, b) => b.change - a.change)[0]
  const loved = [...games].sort((a, b) => likeRatio(b) - likeRatio(a))[0]

  const combined = useMemo<HistoryPoint[]>(() => {
    if (!games.length) return []
    const len = 25
    return Array.from({ length: len }, (_, i) => {
      let sum = 0
      let t = 0
      for (const g of games) {
        const p = g.history[g.history.length - len + i]
        if (p) {
          sum += p.playing
          t = p.t
        }
      }
      return { t, playing: sum }
    })
  }, [games])
  const totalChange = combined.length > 1 && combined[0].playing ? ((combined[combined.length - 1].playing - combined[0].playing) / combined[0].playing) * 100 : 0

  const share = useMemo(() => {
    const sorted = [...games].sort((a, b) => b.playing - a.playing)
    const top = sorted.slice(0, 5).map((g) => ({ name: g.name, value: g.playing }))
    const rest = sorted.slice(5).reduce((s, g) => s + g.playing, 0)
    if (rest > 0) top.push({ name: 'Diğerleri', value: rest })
    return top
  }, [games])

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4" aria-busy aria-label="Özet yükleniyor">
        <Skeleton className="h-[300px] rounded-3xl md:col-span-2 md:row-span-2 md:h-auto" />
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
      </div>
    )
  }
  if (!games.length) return null

  return (
    <motion.div
      className="grid grid-cols-1 gap-4 md:grid-cols-4"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.08 } } }}
    >
      {/* Büyük kart: toplam anlık oyuncu */}
      <motion.div variants={cardVariants} className="md:col-span-2 md:row-span-2">
        <SpotlightCard className="h-full overflow-hidden" glow="rgba(16,185,129,0.5)">
          <div className="flex h-full min-h-[320px] flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-zinc-300">
                <LiveDot /> Listedeki toplam anlık oyuncu
              </p>
              <span className={cn('whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold', totalChange >= 0 ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300')}>
                {fmtPct(totalChange)} · 24s
              </span>
            </div>
            <AnimatedNumber
              value={total}
              duration={1.8}
              className="mt-3 block text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-none tracking-tight text-white"
            />
            <p className="mt-2 text-sm text-zinc-400">{games.length} oyun izleniyor</p>
            <div className="-mx-2 mt-4 min-h-[150px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={combined} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                  <defs>
                    <linearGradient id="total-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="t" tickFormatter={fmtHour} tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={40} />
                  <YAxis hide domain={[(min: number) => Math.floor(min * 0.9), 'dataMax']} />
                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.2)' }}
                    content={({ active, payload }) =>
                      active && payload?.[0] ? (
                        <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
                          <p className="text-zinc-400">{fmtHour(payload[0].payload.t as number)}</p>
                          <p className="mt-0.5 font-semibold text-white">{fmtFull(payload[0].value as number)} oyuncu</p>
                        </div>
                      ) : null
                    }
                  />
                  <Area type="monotone" dataKey="playing" stroke="#10B981" strokeWidth={2} fill="url(#total-fill)" animationDuration={1400} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </SpotlightCard>
      </motion.div>

      {/* En hızlı yükselen */}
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
                <p className="text-sm text-zinc-400">{fmtCompact(rising.playing)} anlık oyuncu</p>
              </div>
              <p className={cn('whitespace-nowrap text-2xl font-semibold', rising.change >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
                {fmtPct(rising.change)}
              </p>
            </div>
          </SpotlightCard>
        </motion.div>
      )}

      {/* En beğenilen */}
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

      {/* Toplam ziyaret */}
      <motion.div variants={cardVariants}>
        <SpotlightCard className="h-full" glow="rgba(6,182,212,0.55)">
          <div className="flex h-full flex-col p-5">
            <p className="flex items-center gap-1.5 text-xs text-cyan-300">
              <Eye className="size-3.5" /> Listedeki toplam ziyaret
            </p>
            <AnimatedNumber value={visits} format="compact" className="mt-auto block pt-3 text-3xl font-semibold tracking-tight text-white" />
          </div>
        </SpotlightCard>
      </motion.div>

      {/* Oyuncu payı */}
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
                <li key={s.name} className="flex items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }} />
                  <span className="truncate text-zinc-300">{s.name}</span>
                  <span className="ml-auto whitespace-nowrap tabular-nums text-zinc-400">%{((s.value / total) * 100).toFixed(1).replace('.', ',')}</span>
                </li>
              ))}
            </ul>
          </div>
        </SpotlightCard>
      </motion.div>

      {/* Platformlar */}
      <motion.div variants={cardVariants}>
        <SpotlightCard className="h-full">
          <div className="flex h-full flex-col p-5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-300">
              <Layers className="size-3.5" /> Platformlar
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {Object.values(providers).map((p) => (
                <li key={p.label} className="flex items-center justify-between gap-2">
                  <span className={p.ready ? 'text-white' : 'text-zinc-500'}>{p.label}</span>
                  {p.ready ? (
                    <span className="flex items-center gap-1.5 text-xs text-emerald-300">
                      <LiveDot className="scale-75" /> aktif
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-500">yakında</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </SpotlightCard>
      </motion.div>
    </motion.div>
  )
}
