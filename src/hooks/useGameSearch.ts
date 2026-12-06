import { useEffect, useState } from 'react'
import { searchGames, type DataMode } from '../services/multiPlatformApi'
import type { PlatformId, SearchSuggestion } from '../types/game'

/** Yazarken 250 ms bekleyip arayan, eski yanıtları yok sayan hook */
export function useGameSearch(query: string, mode: DataMode, platform?: PlatformId) {
  const [results, setResults] = useState<SearchSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [partial, setPartial] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    const timer = setTimeout(async () => {
      const res = await searchGames(q, mode, platform)
      if (cancelled) return
      setResults(res.data)
      setPartial(mode === 'canli' && Boolean(res.error))
      setLoading(false)
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, mode, platform])

  return { results, loading, partial }
}
