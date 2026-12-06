import { motion } from 'framer-motion'
import { Check, Database, Plus, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { cn, fmtCompact, fmtDate, fmtFull, fmtRatio } from '../lib/format'
import { PLATFORM } from '../lib/platform'
import { catalog, likeRatio, matchesQuery, type CatalogStatus } from '../services/multiPlatformApi'
import type { Game, PlatformId } from '../types/game'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'

type CatalogSort = 'oyuncu' | 'begeni' | 'erisim' | 'ad'
const PAGE = 30

interface Props {
  platform: PlatformId
  status: CatalogStatus
  /** Katalog yüklendikçe artar; listeyi yeniden hesaplatır */
  version: number
  watchIds: string[]
  onOpen: (id: string) => void
  onFollow: (id: string) => void
}

/** Platformun tüm oyunlarını (katalog) aranabilir, sıralanabilir ve sayfalı gösterir */
export function CatalogBrowser({ platform, status, version, watchIds, onOpen, onFollow }: Props) {
  const p = PLATFORM[platform]
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('hepsi')
  const [sort, setSort] = useState<CatalogSort>('oyuncu')
  const [minRating, setMinRating] = useState(0)
  const [visible, setVisible] = useState(PAGE)
  const deferredQuery = useDeferredValue(query)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const all = useMemo(() => catalog(platform), [platform, version])
  const genres = useMemo(() => [...new Set(all.map((g) => g.genre))].sort((a, b) => a.localeCompare(b, 'tr')), [all])

  const list = useMemo(() => {
    const sorters: Record<CatalogSort, (a: Game, b: Game) => number> = {
      oyuncu: (a, b) => b.playing - a.playing,
      begeni: (a, b) => likeRatio(b) - likeRatio(a) || b.reach - a.reach,
      erisim: (a, b) => b.reach - a.reach,
      ad: (a, b) => a.name.localeCompare(b.name, 'tr'),
    }
    return all
      .filter((g) => (genre === 'hepsi' || g.genre === genre) && (minRating === 0 || (likeRatio(g) >= minRating && g.upVotes + g.downVotes >= 50)) && matchesQuery(g, deferredQuery))
      .sort(sorters[sort])
  }, [all, genre, minRating, sort, deferredQuery])

  const shown = list.slice(0, visible)
  const count = status.counts[platform]
  const generatedAt = status.meta[platform]?.generatedAt

  return (
    <section aria-labelledby={`catalog-${platform}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id={`catalog-${platform}`} className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Tüm {p.label} oyunları
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-zinc-400">
            <Database className="size-4" />
            {count > 0 ? (
              <>
                <span>
                  <b className="font-semibold text-zinc-200">{fmtFull(count)}</b> oyunluk katalog
                </span>
                {generatedAt && <span className="text-zinc-500">· {fmtDate(generatedAt)} tarihli veri</span>}
              </>
            ) : (
              <span>Katalog henüz oluşturulmadı; yerleşik {all.length} örnek oyun gösteriliyor. README’deki “Katalog” adımlarıyla 5000+ gerçek oyunu indirebilirsin.</span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 focus-within:border-white/25">
          <Search className={cn('size-4', p.text)} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setVisible(PAGE)
            }}
            placeholder={`${fmtFull(all.length)} oyun içinde ara…`}
            className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none focus-visible:outline-none"
            aria-label={`${p.label} kataloğunda ara`}
          />
        </label>
        <Select label="Tür" value={genre} onChange={(v) => { setGenre(v); setVisible(PAGE) }} options={[['hepsi', 'Tüm türler'], ...genres.map((g) => [g, g] as [string, string])]} />
        <Select
          label="En az beğeni"
          value={String(minRating)}
          onChange={(v) => { setMinRating(Number(v)); setVisible(PAGE) }}
          options={[['0', 'Tüm puanlar'], ['70', '%70 ve üzeri'], ['80', '%80 ve üzeri'], ['90', '%90 ve üzeri']]}
        />
        <Select
          label="Sıralama"
          value={sort}
          onChange={(v) => setSort(v as CatalogSort)}
          options={[['oyuncu', 'Anlık oyuncu'], ['begeni', p.ratingLabel], ['erisim', p.reachLabel], ['ad', 'Ada göre (A–Z)']]}
        />
      </div>

      <p className="mt-3 text-xs text-zinc-500" aria-live="polite">
        {fmtFull(list.length)} sonuç{list.length > shown.length ? ` · ilk ${fmtFull(shown.length)} gösteriliyor` : ''}
      </p>

      {list.length === 0 ? (
        <p className="mt-4 rounded-3xl border border-dashed border-white/15 px-6 py-12 text-center text-sm text-zinc-400">Aramana uyan oyun yok. Filtreleri gevşetmeyi dene.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
          {shown.map((g, i) => {
            const ratio = likeRatio(g)
            const followed = watchIds.includes(g.id)
            return (
              <motion.li
                key={g.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i % PAGE, 12) * 0.025 }}
                className="group flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.025] p-2.5 pr-3 transition-colors hover:border-white/15 hover:bg-white/[0.05]"
              >
                <button onClick={() => onOpen(g.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`${g.name} ayrıntıları`}>
                  <span className="w-7 shrink-0 text-right text-xs tabular-nums text-zinc-500">{i + 1}</span>
                  <GameCover cover={g.cover} name={g.name} iconUrl={g.iconUrl} className="size-12 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-white">{g.name}</span>
                    <span className="block truncate text-xs text-zinc-400">
                      {g.creator} · {g.genre}
                    </span>
                  </span>
                  <span className="hidden w-24 shrink-0 text-right sm:block">
                    <span className="flex items-center justify-end gap-1.5 text-sm font-semibold tabular-nums text-white">
                      <LiveDot className="scale-[0.65]" />
                      {fmtCompact(g.playing)}
                    </span>
                    <span className="block text-[11px] text-zinc-500">oyuncu</span>
                  </span>
                  <span className="w-16 shrink-0 text-right">
                    <span className={cn('block text-sm font-semibold tabular-nums', ratio >= 80 ? 'text-emerald-300' : ratio >= 60 ? 'text-amber-300' : 'text-rose-300')}>
                      {g.upVotes + g.downVotes > 0 ? fmtRatio(ratio) : '—'}
                    </span>
                    <span className="block text-[11px] text-zinc-500 sm:hidden">{fmtCompact(g.playing)} oyuncu</span>
                    <span className="hidden text-[11px] text-zinc-500 sm:block">{fmtCompact(g.reach)}</span>
                  </span>
                </button>
                <button
                  onClick={() => !followed && onFollow(g.id)}
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-xl border transition-colors',
                    followed ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white',
                  )}
                  aria-label={followed ? `${g.name} izleme listesinde` : `${g.name} izleme listesine ekle`}
                  title={followed ? 'İzleme listesinde' : 'İzleme listesine ekle'}
                >
                  {followed ? <Check className="size-4" /> : <Plus className="size-4" />}
                </button>
              </motion.li>
            )
          })}
        </ul>
      )}

      {list.length > shown.length && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button onClick={() => setVisible((v) => v + PAGE)} className="h-11 rounded-xl border border-white/10 px-5 text-sm text-zinc-200 hover:border-white/25 hover:bg-white/5">
            {PAGE} oyun daha göster
          </button>
          <button onClick={() => setVisible((v) => v + PAGE * 10)} className="h-11 rounded-xl px-4 text-sm text-zinc-400 hover:bg-white/5 hover:text-zinc-200">
            +{PAGE * 10}
          </button>
        </div>
      )}
    </section>
  )
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-xl border border-white/10 bg-zinc-950 pl-3.5 pr-9 text-sm text-zinc-200 hover:border-white/20 focus:border-white/30 focus:outline-none sm:w-auto"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-500">▾</span>
    </label>
  )
}
