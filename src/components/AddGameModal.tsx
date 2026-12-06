import { AnimatePresence, motion } from 'framer-motion'
import { Check, Plus, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { mockGames } from '../data/mockGames'
import { useGameSearch } from '../hooks/useGameSearch'
import { cn, fmtCompact } from '../lib/format'
import type { DataMode } from '../services/gameApi'
import { GameCover } from './ui/GameCover'
import { Skeleton } from './ui/Skeleton'

interface Props {
  open: boolean
  onClose: () => void
  mode: DataMode
  watchIds: number[]
  onFollow: (universeId: number) => void
}

/** "+ Oyun Takip Et" modalı: ID ya da adla ara, tek tıkla listeye ekle */
export function AddGameModal({ open, onClose, mode, watchIds, onFollow }: Props) {
  const [query, setQuery] = useState('')
  const { results, loading } = useGameSearch(query, mode)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    const t = setTimeout(() => inputRef.current?.focus(), 60)
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  // Boş aramada takip edilmeyen popüler oyunları öner
  const suggestions = query.trim()
    ? results
    : mockGames
        .filter((g) => !watchIds.includes(g.universeId))
        .sort((a, b) => b.playing - a.playing)
        .slice(0, 6)
        .map((g) => ({ ...g }))

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            aria-label="Kapat"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-title"
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="relative w-full max-w-lg overflow-hidden rounded-t-3xl border border-white/10 bg-zinc-950/95 shadow-[0_0_80px_-20px_rgba(139,92,246,0.6)] sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/5 p-6">
              <div>
                <h2 id="add-title" className="text-xl font-semibold text-white">
                  Oyun takip et
                </h2>
                <p className="mt-1 text-sm text-zinc-400">Oyun adı, Universe ID ya da Place ID girin.</p>
              </div>
              <button
                onClick={onClose}
                className="grid size-11 place-items-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white"
                aria-label="Kapat"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="p-6 pb-3">
              <label className="flex h-14 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 focus-within:border-cyan-400/60 focus-within:shadow-[0_0_0_4px_rgba(6,182,212,0.15)]">
                <Search className="size-5 text-cyan-300" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Örn. Blox Fruits ya da 2753915549"
                  className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none focus-visible:outline-none"
                  aria-label="Oyun ara"
                />
              </label>
              <p className="mt-3 text-xs font-medium text-zinc-500">{query.trim() ? 'Sonuçlar' : 'Popüler öneriler'}</p>
            </div>

            <ul className="max-h-[50vh] space-y-1 overflow-y-auto px-4 pb-6">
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
              {!loading && query.trim() && results.length === 0 && (
                <li className="px-2 py-8 text-center text-sm text-zinc-400">Eşleşen oyun bulunamadı.</li>
              )}
              {suggestions.map((s, i) => {
                const followed = watchIds.includes(s.universeId)
                return (
                  <motion.li
                    key={s.universeId}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="flex items-center gap-3 rounded-2xl p-2 hover:bg-white/[0.04]"
                  >
                    <GameCover cover={s.cover} name={s.name} iconUrl={s.iconUrl} className="size-12 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{s.name}</p>
                      <p className="truncate text-xs text-zinc-400">
                        {s.creator} · {fmtCompact(s.playing)} oyuncu
                      </p>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      disabled={followed}
                      onClick={() => onFollow(s.universeId)}
                      className={cn(
                        'flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors',
                        followed
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-violet-600 text-white hover:bg-violet-500 shadow-[0_0_20px_-4px_rgba(139,92,246,0.8)]',
                      )}
                    >
                      {followed ? <Check className="size-4" /> : <Plus className="size-4" />}
                      {followed ? 'Takipte' : 'Ekle'}
                    </motion.button>
                  </motion.li>
                )
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
