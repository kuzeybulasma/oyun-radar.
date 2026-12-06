import { AnimatePresence, motion } from 'framer-motion'
import { Check, Plus, Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useGameSearch } from '../hooks/useGameSearch'
import { cn, fmtCompact } from '../lib/format'
import type { DataMode } from '../services/multiPlatformApi'
import type { PlatformId, SearchSuggestion } from '../types/game'
import { PlatformBadge } from './ui/PlatformBadge'
import { GameCover } from './ui/GameCover'
import { LiveDot } from './ui/LiveDot'
import { Skeleton } from './ui/Skeleton'

interface Props {
  mode: DataMode
  watchIds: string[]
  /** Yalnızca bir platformda ara */
  platform?: PlatformId
  onOpen: (s: SearchSuggestion) => void
  onFollow: (id: string) => void
}

export function SearchBar({ mode, watchIds, platform, onOpen, onFollow }: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const { results, loading, partial } = useGameSearch(query, mode, platform)
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => setActive(0), [results])

  // "/" tuşu ile aramaya odaklan
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    function onClick(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [])

  function choose(s: SearchSuggestion) {
    onOpen(s)
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      choose(results[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    }
  }

  const showPanel = open && query.trim().length > 0

  return (
    <div ref={boxRef} className="relative w-full">
      <div
        className={cn(
          'flex h-16 items-center gap-3 rounded-2xl border bg-black/40 px-5 backdrop-blur-xl transition-all duration-300',
          showPanel
            ? 'border-violet-500/60 shadow-[0_0_0_4px_rgba(139,92,246,0.15),0_0_40px_-8px_rgba(139,92,246,0.6)]'
            : 'border-white/10 hover:border-white/20',
        )}
      >
        <Search className="size-5 shrink-0 text-violet-300" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={
            platform === 'steam'
              ? 'Steam oyun adı ya da App ID ile ara…'
              : platform === 'roblox'
                ? 'Oyun adı, Universe ID ya da Place ID ile ara…'
                : 'Oyun adı, Roblox Universe/Place ID ya da Steam App ID…'
          }
          className="h-full min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none focus-visible:outline-none"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Oyun ara"
          autoComplete="off"
          spellCheck={false}
        />
        {query ? (
          <button
            onClick={() => setQuery('')}
            className="grid size-9 place-items-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Aramayı temizle"
          >
            <X className="size-4" />
          </button>
        ) : (
          <kbd className="hidden rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-zinc-400 sm:block">/</kbd>
        )}
      </div>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
          >
            {partial && (
              <p className="border-b border-white/5 bg-amber-500/10 px-4 py-2 text-xs text-amber-300">
                Bazı platformlarda canlı aramaya ulaşılamadı; o platformlar için örnek veride aranıyor.
              </p>
            )}
            <ul id={listId} role="listbox" className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
              {loading &&
                results.length === 0 &&
                Array.from({ length: 3 }, (_, i) => (
                  <li key={i} className="flex items-center gap-3 p-2">
                    <Skeleton className="size-11 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </li>
                ))}
              {!loading && results.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-zinc-400">
                  “{query}” için sonuç bulunamadı. Bir Roblox Place/Universe ID ya da Steam App ID deneyin.
                </li>
              )}
              {results.map((s, i) => {
                const followed = watchIds.includes(s.id)
                return (
                  <li
                    key={s.id}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-xl p-2 transition-colors',
                      i === active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]',
                    )}
                    onClick={() => choose(s)}
                  >
                    <GameCover cover={s.cover} name={s.name} iconUrl={s.iconUrl} className="size-11 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{s.name}</p>
                      <p className="flex items-center gap-1.5 truncate text-xs text-zinc-400">
                        <PlatformBadge platform={s.platform} className="py-0 text-[10px]" />
                        <span className="truncate">
                          {s.creator} · ID {s.externalId}
                        </span>
                      </p>
                    </div>
                    {s.playing !== undefined && (
                      <span className="hidden items-center gap-1.5 whitespace-nowrap text-sm text-emerald-300 sm:flex">
                        <LiveDot className="scale-75" />
                        {fmtCompact(s.playing)}
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!followed) onFollow(s.id)
                      }}
                      className={cn(
                        'grid size-11 shrink-0 place-items-center rounded-xl border transition-colors',
                        followed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/10 text-zinc-300 hover:border-violet-400/60 hover:bg-violet-500/15 hover:text-white',
                      )}
                      aria-label={followed ? 'Takip ediliyor' : `${s.name} oyununu takip et`}
                    >
                      {followed ? <Check className="size-4" /> : <Plus className="size-4" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
