import { AnimatePresence, motion } from 'framer-motion'
import { Clock3, Crown, ExternalLink, Pencil, Plus, Server, Trash2, Users } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn, fmtFull, fmtHour, fmtRatio, timeAgo } from '../lib/format'
import { estimateServers, likeRatio } from '../services/multiPlatformApi'
import type { StudioGame } from '../types/game'
import { cardVariants } from './GameCard'
import { STATUS_LABEL } from './StudioGameModal'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { SpotlightCard } from './ui/SpotlightCard'

const STATUS_STYLE = {
  yayinda: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  beta: 'border-violet-400/30 bg-violet-400/10 text-violet-200',
  gelistirme: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
} as const

function freshness(iso?: string) {
  if (!iso) return { label: 'Tarih yok', cls: 'text-zinc-400' }
  const days = (Date.now() - new Date(iso).getTime()) / 86_400_000
  if (days < 7) return { label: `Güncel · ${timeAgo(iso)}`, cls: 'text-emerald-300' }
  if (days < 30) return { label: timeAgo(iso), cls: 'text-amber-300' }
  return { label: `Güncelleme bekliyor · ${timeAgo(iso)}`, cls: 'text-rose-300' }
}

interface Props {
  games: GameWithStats[]
  raw: StudioGame[]
  expanded?: boolean
  onAdd: () => void
  onEdit: (g: StudioGame) => void
  onDelete: (g: StudioGame) => void
  onOpen: (g: GameWithStats) => void
}

export function StudioShowcase({ games, raw, expanded = false, onAdd, onEdit, onDelete, onOpen }: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const totalPlaying = games.reduce((s, g) => s + g.playing, 0)
  const totalVisits = games.reduce((s, g) => s + g.reach, 0)
  const avgLike = games.length ? games.reduce((s, g) => s + likeRatio(g), 0) / games.length : 0

  const combined = useMemo(() => {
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

  return (
    <section aria-labelledby="studio-title" className="relative">
      {/* Altın → mor çerçeve */}
      <div className="rounded-[28px] bg-gradient-to-br from-amber-400/70 via-amber-500/20 to-violet-600/70 p-px shadow-[0_0_80px_-30px_rgba(245,158,11,0.7)]">
        <div className="relative overflow-hidden rounded-[27px] bg-[#0c0a09]/95 p-5 sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-amber-500/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 left-10 size-72 rounded-full bg-violet-600/15 blur-3xl" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-400/20 to-violet-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                <Crown className="size-3.5" /> Geliştirici Portföyüm
              </span>
              <h2 id="studio-title" className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Benim Stüdyom
              </h2>
              <p className="mt-1 max-w-xl text-sm text-zinc-400">Roblox Studio’da geliştirdiğin oyunlar, tek vitrinde. Eklediklerin bu tarayıcıda kalıcı olarak saklanır.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Stat label="Toplam anlık oyuncu" value={<AnimatedNumber value={totalPlaying} />} live />
              <Stat label="Toplam ziyaret" value={<AnimatedNumber value={totalVisits} format="compact" />} />
              <Stat label="Ortalama beğeni" value={<span>{fmtRatio(avgLike)}</span>} />
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={onAdd}
                className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-violet-600 px-4 text-sm font-semibold text-white shadow-[0_0_26px_-6px_rgba(245,158,11,0.9)]"
              >
                <Plus className="size-4" /> Stüdyo Oyunumu Ekle
              </motion.button>
            </div>
          </div>

          {games.length === 0 ? (
            <div className="relative mt-6 flex flex-col items-center rounded-3xl border border-dashed border-amber-400/30 px-6 py-12 text-center">
              <p className="text-lg font-medium text-white">Vitrin şu an boş</p>
              <p className="mt-2 max-w-sm text-sm text-zinc-400">İlk oyununu ekle; adını, Place ID’sini, türünü ve küçük resmini girmen yeterli.</p>
              <button onClick={onAdd} className="mt-5 flex h-11 items-center gap-2 rounded-xl border border-amber-400/40 px-5 text-sm text-amber-100 hover:bg-amber-400/10">
                <Plus className="size-4" /> Oyun ekle
              </button>
            </div>
          ) : (
            <motion.div
              className={cn('relative mt-6 grid grid-cols-1 gap-4', expanded ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2')}
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.08 } } }}
            >
              {expanded && games.length > 0 && (
                <motion.div variants={cardVariants} className="md:col-span-2 xl:col-span-3">
                  <SpotlightCard glow="rgba(245,158,11,0.5)">
                    <div className="p-5">
                      <p className="flex items-center gap-2 text-sm text-zinc-300">
                        <LiveDot color="bg-amber-400" /> Stüdyonun son 24 saati
                      </p>
                      <div className="mt-3 h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={combined} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                            <defs>
                              <linearGradient id="studio-fill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.45} />
                                <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="t" tickFormatter={fmtHour} tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={40} />
                            <YAxis hide domain={[(m: number) => Math.floor(m * 0.85), 'dataMax']} />
                            <Tooltip
                              cursor={{ stroke: 'rgba(245,158,11,0.4)' }}
                              content={({ active, payload }) =>
                                active && payload?.[0] ? (
                                  <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-3 py-2 text-xs">
                                    <p className="text-zinc-400">{fmtHour(payload[0].payload.t as number)}</p>
                                    <p className="font-semibold text-white">{fmtFull(payload[0].value as number)} oyuncu</p>
                                  </div>
                                ) : null
                              }
                            />
                            <Area type="monotone" dataKey="playing" stroke="#F59E0B" strokeWidth={2} fill="url(#studio-fill)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="mt-2 text-xs text-zinc-500">Elle girilen sayılarda eğri model tabanlı tahmindir; ID bağlıysa canlı ölçümler işlenir.</p>
                    </div>
                  </SpotlightCard>
                </motion.div>
              )}

              <AnimatePresence mode="popLayout">
                {games.map((g) => {
                  const src = raw.find((r) => `studio:${r.id}` === g.id)
                  if (!src) return null
                  const ratio = likeRatio(g)
                  const fresh = freshness(g.updated)
                  const confirming = confirmId === src.id
                  return (
                    <motion.div key={g.id} variants={cardVariants} layout exit={{ opacity: 0, scale: 0.95, filter: 'blur(6px)' }}>
                      <SpotlightCard interactive glow="rgba(245,158,11,0.6)" className="h-full border-amber-400/15" onClick={() => !confirming && onOpen(g)}>
                        <div className="flex h-full cursor-pointer flex-col p-5">
                          <div className="flex items-start gap-4">
                            <GameCover cover={g.cover} name={g.name} iconUrl={g.iconUrl} className="size-16 ring-amber-400/30" />
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-[17px] font-semibold text-white">{g.name}</h3>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-medium', STATUS_STYLE[src.status])}>{STATUS_LABEL[src.status]}</span>
                                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300">{g.genre}</span>
                              </div>
                            </div>
                            <div className="-mr-2 -mt-2 flex shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button onClick={() => onEdit(src)} className="grid size-10 place-items-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white" aria-label={`${g.name} düzenle`} title="Düzenle">
                                <Pencil className="size-4" />
                              </button>
                              <button onClick={() => setConfirmId(src.id)} className="grid size-10 place-items-center rounded-xl text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300" aria-label={`${g.name} sil`} title="Sil">
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-5 grid grid-cols-3 gap-3">
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                                <LiveDot className="scale-[0.8]" /> Anlık
                              </p>
                              <AnimatedNumber value={g.playing} className="mt-1 block text-xl font-semibold text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                                <Users className="size-3.5" /> Ziyaret
                              </p>
                              <AnimatedNumber value={g.reach} format="compact" className="mt-1 block text-xl font-semibold text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                                <Server className="size-3.5" /> Sunucu
                              </p>
                              <AnimatedNumber value={estimateServers(g)} className="mt-1 block text-xl font-semibold text-white" />
                            </div>
                          </div>

                          <div className="mt-4">
                            <div className="flex justify-between text-xs">
                              <span className="text-zinc-400">Beğeni oranı</span>
                              <span className="font-medium text-zinc-200">{fmtRatio(ratio)}</span>
                            </div>
                            <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-rose-500/70">
                              <motion.div
                                className="h-full rounded-full bg-emerald-400"
                                initial={{ width: 0 }}
                                animate={{ width: `${ratio}%` }}
                                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                              />
                            </div>
                          </div>

                          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs">
                            <span className={cn('flex items-center gap-1.5', fresh.cls)}>
                              <Clock3 className="size-3.5 shrink-0" /> {fresh.label}
                            </span>
                            {g.url && (
                              <a
                                href={g.url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="flex h-9 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-amber-200 hover:bg-amber-400/10"
                              >
                                Roblox’ta aç <ExternalLink className="size-3" />
                              </a>
                            )}
                          </div>

                          <AnimatePresence>
                            {confirming && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}
                                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 rounded-3xl bg-zinc-950/92 p-6 text-center backdrop-blur-sm"
                              >
                                <p className="text-sm text-zinc-200">
                                  <b className="text-white">{g.name}</b> vitrinden silinsin mi?
                                </p>
                                <div className="flex gap-2">
                                  <button onClick={() => setConfirmId(null)} className="h-11 rounded-xl border border-white/15 px-4 text-sm text-zinc-200 hover:bg-white/5">
                                    Vazgeç
                                  </button>
                                  <button
                                    onClick={() => {
                                      setConfirmId(null)
                                      onDelete(src)
                                    }}
                                    className="h-11 rounded-xl bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-500"
                                  >
                                    Evet, sil
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </SpotlightCard>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

function Stat({ label, value, live }: { label: string; value: ReactNode; live?: boolean }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs text-zinc-400">
        {live && <LiveDot className="scale-75" />}
        {label}
      </p>
      <div className="mt-0.5 text-2xl font-semibold tracking-tight text-white">{value}</div>
    </div>
  )
}

