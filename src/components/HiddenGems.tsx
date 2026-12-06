import { AnimatePresence, motion } from 'framer-motion'
import { Check, Gem, Play, Plus, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { GEM_TAGS } from '../data/hiddenGems'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn, fmtCompact, fmtRatio } from '../lib/format'
import { gemMeta, likeRatio } from '../services/multiPlatformApi'
import type { GemTag } from '../types/game'
import { cardVariants } from './GameCard'
import { AnimatedNumber } from './ui/AnimatedNumber'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { Skeleton } from './ui/Skeleton'
import { SpotlightCard } from './ui/SpotlightCard'

type Filter = 'Tümü' | GemTag
const FILTERS: Filter[] = ['Tümü', ...GEM_TAGS]

interface Props {
  gems: GameWithStats[]
  loading: boolean
  watchIds: string[]
  onOpen: (g: GameWithStats) => void
  onFollow: (id: string) => void
  /** Ana sayfada kısaltılmış gösterim */
  limit?: number
  onSeeAll?: () => void
}

export function HiddenGems({ gems, loading, watchIds, onOpen, onFollow, limit, onSeeAll }: Props) {
  const [filter, setFilter] = useState<Filter>('Tümü')
  const [visible, setVisible] = useState(12)
  const meta = gemMeta

  const list = useMemo(() => {
    const filtered = gems
      .filter((g) => likeRatio(g) >= 90 || meta.get(g.id))
      .filter((g) => filter === 'Tümü' || meta.get(g.id)?.tags.includes(filter))
      // El seçkisi önce, sonra beğeniye göre
      .sort((a, b) => Number(Boolean(meta.get(b.id)?.curated)) - Number(Boolean(meta.get(a.id)?.curated)) || likeRatio(b) - likeRatio(a))
    return filtered
  }, [gems, filter, meta])
  const shown = list.slice(0, limit ?? visible)

  return (
    <section aria-labelledby="gems-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-fuchsia-300">
            <Gem className="size-3.5" /> Roblox keşif seçkisi
          </p>
          <h2 id="gems-title" className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Hidden Gems
          </h2>
          <p className="mt-1 max-w-xl text-sm text-zinc-400">
            %90 üzeri beğeni alan ama ana akışta kaybolmuş, milyonlara ulaşmamış oyunlar.
            {!loading && <span className="text-zinc-500"> · {list.length} cevher</span>}
          </p>
        </div>
        {onSeeAll && (
          <button onClick={onSeeAll} className="h-11 self-start whitespace-nowrap rounded-xl border border-white/10 px-4 text-sm text-zinc-200 hover:border-fuchsia-400/50 hover:bg-fuchsia-500/10 sm:self-auto">
            Tüm cevherleri gör
          </button>
        )}
      </div>

      <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist" aria-label="Etiket filtresi">
        <div className="inline-flex gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => {
                setFilter(f)
                setVisible(12)
              }}
              className={cn(
                'relative h-10 whitespace-nowrap rounded-full border px-4 text-sm transition-colors',
                filter === f ? 'border-transparent text-white' : 'border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200',
              )}
            >
              {filter === f && (
                <motion.span
                  layoutId="gem-filter"
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-fuchsia-600/80 to-violet-600/80 shadow-[0_0_22px_-6px_rgba(217,70,239,0.9)]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: limit ?? 6 }, (_, i) => (
              <Skeleton key={i} className="h-72 rounded-3xl" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-white/15 px-6 py-12 text-center text-sm text-zinc-400">Bu etikette şimdilik cevher yok. Başka bir filtre dene.</p>
        ) : (
          <motion.div
            key={filter}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.06 } } }}
          >
            <AnimatePresence mode="popLayout">
              {shown.map((g) => {
                const m = meta.get(g.id)
                const ratio = likeRatio(g)
                const followed = watchIds.includes(g.id)
                return (
                  <motion.div key={g.id} variants={cardVariants} layout="position">
                    <SpotlightCard interactive glow="rgba(217,70,239,0.55)" className="h-full cursor-pointer" onClick={() => onOpen(g)}>
                      <div className="flex h-full flex-col p-5">
                        <div className="flex items-start gap-4">
                          <GameCover cover={g.cover} name={g.name} iconUrl={g.iconUrl} className="size-16" />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-[17px] font-semibold text-white">{g.name}</h3>
                            <p className="truncate text-sm text-zinc-400">{g.creator}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {(m?.badges ?? []).map((b) => (
                                <span key={b} className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-2 py-0.5 text-[11px] font-medium text-fuchsia-200">
                                  <Sparkles className="size-3" /> {b}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-zinc-300">{g.description}</p>

                        <div className="mt-4 flex items-end justify-between gap-3">
                          <div>
                            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                              <LiveDot className="scale-[0.8]" /> Anlık oyuncu
                            </p>
                            <AnimatedNumber value={g.playing} className="mt-0.5 block text-xl font-semibold text-white" />
                          </div>
                          <p className="text-right text-xs text-zinc-500">{fmtCompact(g.reach)} ziyaret</p>
                        </div>

                        <div className="mt-3">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-400">Beğeni oranı</span>
                            <span className="font-medium text-emerald-300">{fmtRatio(ratio)}</span>
                          </div>
                          <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-rose-500/70">
                            <motion.div
                              className="h-full rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)]"
                              initial={{ width: 0 }}
                              animate={{ width: `${ratio}%` }}
                              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                            />
                          </div>
                        </div>

                        <div className="mt-auto flex gap-2 pt-5" onClick={(e) => e.stopPropagation()}>
                          <a
                            href={g.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 text-sm font-semibold text-white shadow-[0_0_24px_-8px_rgba(244,63,94,0.9)] transition hover:brightness-110"
                          >
                            <Play className="size-4 fill-current" /> Roblox’ta Oyna
                          </a>
                          <button
                            onClick={() => !followed && onFollow(g.id)}
                            className={cn(
                              'grid size-11 shrink-0 place-items-center rounded-xl border transition-colors',
                              followed ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-white/10 text-zinc-300 hover:border-fuchsia-400/60 hover:bg-fuchsia-500/10',
                            )}
                            aria-label={followed ? 'İzleme listesinde' : `${g.name} oyununu izleme listesine ekle`}
                            title={followed ? 'İzleme listesinde' : 'İzleme listesine ekle'}
                          >
                            {followed ? <Check className="size-4" /> : <Plus className="size-4" />}
                          </button>
                        </div>
                      </div>
                    </SpotlightCard>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </motion.div>
        )}
        {!loading && !limit && list.length > shown.length && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={() => setVisible((v) => v + 12)}
              className="h-11 rounded-xl border border-white/10 px-5 text-sm text-zinc-200 hover:border-fuchsia-400/50 hover:bg-fuchsia-500/10"
            >
              Daha fazla göster ({list.length - shown.length} cevher daha)
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
