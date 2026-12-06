import { useCallback, useState } from 'react'
import { studioSamples } from '../data/studioSamples'
import { KEYS, readStore, writeStore } from '../lib/storage'
import type { StudioGame } from '../types/game'

export type StudioDraft = Omit<StudioGame, 'id' | 'updated'> & { id?: string; updated?: string }

/** "Benim Stüdyom" oyunlarını localStorage'da kalıcı tutan CRUD hook'u */
export function useStudio() {
  const [games, setGames] = useState<StudioGame[]>(() => readStore<StudioGame[]>(KEYS.studio, studioSamples))
  const [saveFailed, setSaveFailed] = useState(false)

  const persist = useCallback((next: StudioGame[]) => {
    setGames(next)
    setSaveFailed(!writeStore(KEYS.studio, next))
  }, [])

  const upsert = useCallback(
    (draft: StudioDraft) => {
      const now = new Date().toISOString()
      const id = draft.id ?? (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()))
      const game: StudioGame = { ...draft, id, updated: draft.updated ?? now }
      const exists = games.some((g) => g.id === id)
      persist(exists ? games.map((g) => (g.id === id ? game : g)) : [game, ...games])
      return id
    },
    [games, persist],
  )

  const remove = useCallback((id: string) => persist(games.filter((g) => g.id !== id)), [games, persist])

  /** Silinen bir oyunu eski yerine geri koyar (geri al) */
  const restore = useCallback(
    (game: StudioGame, index: number) => {
      const next = [...games]
      next.splice(Math.min(index, next.length), 0, game)
      persist(next)
    },
    [games, persist],
  )

  const resetToSamples = useCallback(() => persist(studioSamples), [persist])

  return { games, upsert, remove, restore, resetToSamples, saveFailed }
}
