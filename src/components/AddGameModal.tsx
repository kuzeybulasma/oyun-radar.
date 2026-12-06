import { motion } from 'framer-motion'
import { Check, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useGameSearch } from '../hooks/useGameSearch'
import { cn, fmtCompact } from '../lib/format'
import { PLATFORM } from '../lib/platform'
import { catalog, type DataMode } from '../services/multiPlatformApi'
import type { PlatformId, SearchSuggestion } from '../types/game'
import { GameCover } from './ui/GameCover'
import { Modal } from './ui/Modal'
import { PlatformIcon } from './ui/PlatformBadge'
import { Skeleton } from './ui/Skeleton'

interface Props {
  open: boolean
  onClose: () => void
  mode: DataMode
  watchIds: string[]
  onFollow: (id: string) => void
  defaultPlatform?: PlatformId
}

/** "+ Oyun Takip Et": platform seç, ad ya da ID ile ara, tek tıkla izleme listesine ekle */
export function AddGameModal({ open, onClose, mode, watchIds, onFollow, defaultPlatform = 'roblox' }: Props) {
  const [platform, setPlatform] = useState<PlatformId>(defaultPlatform)
  const [query, setQuery] = useState('')
  const { results, loading } = useGameSearch(query, mode, platform)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setPlatform(defaultPlatform)
    const t = setTimeout(() => inputRef.current?.focus(), 80)
    return () => clearTimeout(t)
  }, [open, defaultPlatform])

  const suggestions: SearchSuggestion[] = useMemo(
    () =>
      query.trim()
        ? results
        : catalog(platform)
            .filter((g) => !watchIds.includes(g.id) && !g.id.startsWith('roblox:p'))
            .slice(0, 6)
            .map((g) => ({ id: g.id, platform: g.platform, externalId: g.externalId, name: g.name, creator: g.creator, playing: g.playing, iconUrl: g.iconUrl, cover: g.cover })),
    [query, results, platform, watchIds],
  )

  return (
    <Modal open={open} onClose={onClose} title="Oyun takip et" subtitle="Platform seç, oyun adını ya da ID’sini yaz." glow={PLATFORM[platform].glow}>
      <div className="p-5 pb-3 sm:p-6 sm:pb-3">
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1" role="radiogroup" aria-label="Platform">
          {(['roblox', 'steam'] as PlatformId[]).map((p) => (
            <button
              key={p}
              role="radio"
              aria-checked={platform === p}
              onClick={() => setPlatform(p)}
              className={cn('relative flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors', platform === p ? 'text-white' : 'text-zinc-400 hover:text-zinc-200')}
            >
              {platform === p && (
                <motion.span layoutId="add-platform" className={cn('absolute inset-0 rounded-xl bg-gradient-to-r opacity-80', PLATFORM[p].gradient)} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
              )}
              <PlatformIcon platform={p} className="relative size-4" />
              <span className="relative">{PLATFORM[p].label}</span>
            </button>
          ))}
        </div>

        <label className="mt-4 flex h-14 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 focus-within:border-sky-400/60 focus-within:shadow-[0_0_0_4px_rgba(56,189,248,0.15)]">
          <Search className="size-5 text-sky-300" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={platform === 'steam' ? 'Örn. Stardew Valley ya da 413150' : 'Örn. Blox Fruits ya da 2753915549'}
            className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none focus-visible:outline-none"
            aria-label="Oyun ara"
          />
        </label>
        <p className="mt-3 text-xs font-medium text-zinc-500">{query.trim() ? 'Sonuçlar' : `Popüler ${PLATFORM[platform].label} önerileri`}</p>
      </div>

      <ul className="space-y-1 px-3 pb-5 sm:px-4">
        {loading &&
          results.length === 0 &&
          Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 p-2">
              <Skeleton className="size-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </li>
          ))}
        {!loading && query.trim() && results.length === 0 && <li className="px-2 py-8 text-center text-sm text-zinc-400">Eşleşen oyun bulunamadı.</li>}
        {!query.trim() && suggestions.length === 0 && <li className="px-2 py-8 text-center text-sm text-zinc-400">Bu platformdaki tüm önerileri zaten takip ediyorsun.</li>}
        {suggestions.map((s, i) => {
          const followed = watchIds.includes(s.id)
          return (
            <motion.li key={s.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-white/[0.04]">
              <GameCover cover={s.cover} name={s.name} iconUrl={s.iconUrl} className="size-12 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-white">{s.name}</p>
                <p className="truncate text-xs text-zinc-400">
                  {s.creator}
                  {s.playing !== undefined && ` · ${fmtCompact(s.playing)} oyuncu`}
                </p>
              </div>
              <motion.button
                whileTap={{ scale: 0.92 }}
                disabled={followed}
                onClick={() => onFollow(s.id)}
                className={cn(
                  'flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors',
                  followed ? 'bg-emerald-500/15 text-emerald-300' : cn('bg-gradient-to-r text-white hover:brightness-110', PLATFORM[s.platform].gradient),
                )}
              >
                {followed ? <Check className="size-4" /> : <Plus className="size-4" />}
                {followed ? 'Takipte' : 'Ekle'}
              </motion.button>
            </motion.li>
          )
        })}
      </ul>
    </Modal>
  )
}
