import { AnimatePresence, motion } from 'framer-motion'
import { Flame, Plus, Rocket, ThumbsUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn } from '../lib/format'
import { likeRatio, providers } from '../services/gameApi'
import type { Genre, PlatformId, SortKey } from '../types/game'
import { GameCard } from './GameCard'
import { GameCardSkeleton } from './ui/Skeleton'

const sorts: { key: SortKey; label: string; Icon: typeof Flame }[] = [
  { key: 'populer', label: 'En çok oynanan', Icon: Flame },
  { key: 'yukselen', label: 'En hızlı yükselen', Icon: Rocket },
  { key: 'begeni', label: 'En yüksek beğeni', Icon: ThumbsUp },
]

const sorters: Record<SortKey, (a: GameWithStats, b: GameWithStats) => number> = {
  populer: (a, b) => b.playing - a.playing,
  yukselen: (a, b) => b.change - a.change,
  begeni: (a, b) => likeRatio(b) - likeRatio(a),
}

interface Props {
  games: GameWithStats[]
  loading: boolean
  onOpen: (g: GameWithStats) => void
  onRemove: (universeId: number) => void
  onAdd: () => void
}

export function Watchlist({ games, loading, onOpen, onRemove, onAdd }: Props) {
  const [sort, setSort] = useState<SortKey>('populer')
  const [platform, setPlatform] = useState<PlatformId>('roblox')
  const [genre, setGenre] = useState<Genre | 'hepsi'>('hepsi')

  const genres = useMemo(() => [...new Set(games.map((g) => g.genre))].sort((a, b) => a.localeCompare(b, 'tr')), [games])
  const list = useMemo(
    () =>
      games
        .filter((g) => g.platform === platform && (genre === 'hepsi' || g.genre === genre))
        .sort(sorters[sort]),
    [games, platform, genre, sort],
  )

  return (
    <section aria-labelledby="watch-title" className="mt-14">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="watch-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            İzleme listesi
          </h2>
          <p className="mt-1 text-sm text-zinc-400">Takip ettiğin oyunları yan yana kıyasla. Ayrıntı için karta dokun.</p>
        </div>

        {/* Sıralama: kayan seçili hap */}
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Sıralama">
          <div className="inline-flex gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            {sorts.map(({ key, label, Icon }) => (
              <button
                key={key}
                role="tab"
                aria-selected={sort === key}
                onClick={() => setSort(key)}
                className={cn(
                  'relative flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors',
                  sort === key ? 'text-white' : 'text-zinc-400 hover:text-zinc-200',
                )}
              >
                {sort === key && (
                  <motion.span
                    layoutId="sort-pill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600/80 to-cyan-500/60 shadow-[0_0_24px_-6px_rgba(139,92,246,0.9)]"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="relative size-4" />
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Platform ve tür filtreleri */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(Object.keys(providers) as PlatformId[]).map((p) => {
          const info = providers[p]
          return (
            <button
              key={p}
              disabled={!info.ready}
              onClick={() => setPlatform(p)}
              className={cn(
                'flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition-colors',
                platform === p
                  ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200'
                  : 'border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200',
                !info.ready && 'cursor-not-allowed opacity-50 hover:border-white/10 hover:text-zinc-400',
              )}
            >
              {info.label}
              {!info.ready && <span className="rounded-full bg-white/10 px-1.5 text-[10px] uppercase">yakında</span>}
            </button>
          )
        })}
        <span className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
        <label className="relative">
          <span className="sr-only">Türe göre filtrele</span>
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value as Genre | 'hepsi')}
            className="h-10 appearance-none rounded-full border border-white/10 bg-zinc-950 pl-4 pr-9 text-sm text-zinc-200 hover:border-white/20 focus:border-violet-400/60 focus:outline-none"
          >
            <option value="hepsi">Tüm türler</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-500">▾</span>
        </label>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <GameCardSkeleton key={i} />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
            <p className="text-lg font-medium text-white">
              {games.length === 0 ? 'Henüz takip ettiğin bir oyun yok' : 'Bu filtreye uyan oyun yok'}
            </p>
            <p className="mt-2 max-w-sm text-sm text-zinc-400">
              {games.length === 0
                ? 'Arama çubuğunu kullan ya da aşağıdaki düğmeyle popüler oyunlardan birini ekle.'
                : 'Tür filtresini “Tüm türler” olarak değiştirmeyi dene.'}
            </p>
            {games.length === 0 && (
              <button
                onClick={onAdd}
                className="mt-6 flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 font-medium text-white hover:bg-violet-500"
              >
                <Plus className="size-4" /> Oyun takip et
              </button>
            )}
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } }}
          >
            <AnimatePresence mode="popLayout">
              {list.map((g, i) => (
                <GameCard key={g.id} game={g} rank={i + 1} onOpen={() => onOpen(g)} onRemove={() => onRemove(g.universeId)} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  )
}
