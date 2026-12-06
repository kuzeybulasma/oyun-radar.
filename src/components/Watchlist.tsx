import { AnimatePresence, motion } from 'framer-motion'
import { Columns2, Flame, LayoutGrid, Plus, Rocket, ThumbsUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { GameWithStats } from '../hooks/useDashboard'
import { cn } from '../lib/format'
import { PLATFORM } from '../lib/platform'
import { likeRatio } from '../services/multiPlatformApi'
import type { PlatformId, SortKey } from '../types/game'
import { GameCard } from './GameCard'
import { PlatformIcon } from './ui/PlatformBadge'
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
  scope: 'tumu' | PlatformId
  onOpen: (g: GameWithStats) => void
  onRemove: (id: string) => void
  onAdd: () => void
}

export function Watchlist({ games, loading, scope, onOpen, onRemove, onAdd }: Props) {
  const [sort, setSort] = useState<SortKey>('populer')
  const [genre, setGenre] = useState<string>('hepsi')
  const [view, setView] = useState<'kart' | 'kiyas'>('kart')

  const genres = useMemo(() => [...new Set(games.map((g) => g.genre))].sort((a, b) => a.localeCompare(b, 'tr')), [games])
  const list = useMemo(() => games.filter((g) => genre === 'hepsi' || g.genre === genre).sort(sorters[sort]), [games, genre, sort])
  const canCompare = scope === 'tumu'
  const compare = canCompare && view === 'kiyas'

  return (
    <section aria-labelledby="watch-title">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="watch-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            İzleme listesi
          </h2>
          <p className="mt-1 text-sm text-zinc-400">Roblox ve Steam oyunlarını aynı ölçüde kıyasla. Ayrıntılı analiz için karta dokun.</p>
        </div>
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Sıralama">
          <div className="inline-flex gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            {sorts.map(({ key, label, Icon }) => (
              <button
                key={key}
                role="tab"
                aria-selected={sort === key}
                onClick={() => setSort(key)}
                className={cn('relative flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors', sort === key ? 'text-white' : 'text-zinc-400 hover:text-zinc-200')}
              >
                {sort === key && (
                  <motion.span
                    layoutId="sort-pill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600/80 to-sky-500/60 shadow-[0_0_24px_-6px_rgba(139,92,246,0.9)]"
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

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <label className="relative">
          <span className="sr-only">Türe göre filtrele</span>
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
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
        {canCompare && (
          <div className="ml-auto inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1" role="radiogroup" aria-label="Görünüm">
            {(
              [
                { key: 'kart', label: 'Kartlar', Icon: LayoutGrid },
                { key: 'kiyas', label: 'Yan yana kıyasla', Icon: Columns2 },
              ] as const
            ).map(({ key, label, Icon }) => (
              <button
                key={key}
                role="radio"
                aria-checked={view === key}
                onClick={() => setView(key)}
                className={cn('relative flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm transition-colors', view === key ? 'text-white' : 'text-zinc-400 hover:text-zinc-200')}
              >
                {view === key && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-white/10" />}
                <Icon className="relative size-4" />
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        )}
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
            <p className="text-lg font-medium text-white">{games.length === 0 ? 'Bu platformda takip ettiğin oyun yok' : 'Bu filtreye uyan oyun yok'}</p>
            <p className="mt-2 max-w-sm text-sm text-zinc-400">
              {games.length === 0 ? 'Arama çubuğunu kullan ya da popüler oyunlardan birini ekle.' : 'Tür filtresini “Tüm türler” olarak değiştirmeyi dene.'}
            </p>
            {games.length === 0 && (
              <button onClick={onAdd} className="mt-6 flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 font-medium text-white hover:bg-violet-500">
                <Plus className="size-4" /> Oyun takip et
              </button>
            )}
          </div>
        ) : compare ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {(['roblox', 'steam'] as PlatformId[]).map((p) => {
              const col = list.filter((g) => g.platform === p)
              return (
                <div key={p} className="min-w-0">
                  <div className="mb-3 flex items-center gap-2 border-b pb-3" style={{ borderColor: `${PLATFORM[p].primary}40` }}>
                    <PlatformIcon platform={p} className={cn('size-5', PLATFORM[p].text)} />
                    <h3 className="font-semibold text-white">{PLATFORM[p].label}</h3>
                    <span className="text-sm text-zinc-500">{col.length} oyun</span>
                  </div>
                  {col.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-zinc-500">Bu platformdan takip edilen oyun yok.</p>
                  ) : (
                    <motion.div className="grid gap-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
                      {col.map((g, i) => (
                        <GameCard key={g.id} game={g} rank={i + 1} compact onOpen={() => onOpen(g)} onRemove={() => onRemove(g.id)} />
                      ))}
                    </motion.div>
                  )}
                </div>
              )
            })}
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
                <GameCard key={g.id} game={g} rank={i + 1} onOpen={() => onOpen(g)} onRemove={() => onRemove(g.id)} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  )
}
