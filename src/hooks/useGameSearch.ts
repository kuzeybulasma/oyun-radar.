import { useEffect, useState } from 'react'
import { searchGames, type DataMode } from '../services/gameApi'
import type { SearchSuggestion } from '../types/game'

/** Yazarken 250 ms bekleyip arama yapan, eski yanıtları yok sayan hook */
export function useGameSearch(query: string, mode: DataMode) {
  const [results, setResults] = useState<SearchSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [fellBack, setFellBack] = useState(false)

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
      const res = await searchGames(q, mode)
      if (cancelled) return
      setResults(res.data)
      setFellBack(mode === 'canli' && res.usedMode === 'ornek')
      setLoading(false)
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, mode])

  return { results, loading, fellBack }
}
