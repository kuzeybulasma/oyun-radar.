import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_WATCHLIST } from '../data/mockGames'
import { change24h, getHistory, loadGames, tickMockPlayers, type DataMode } from '../services/gameApi'
import type { Game, HistoryPoint } from '../types/game'

const WATCH_KEY = 'oyunradar:izleme-listesi'
const MODE_KEY = 'oyunradar:veri-modu'

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function writeStore(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* depolama kapalı: oturum boyunca bellekte kalır */
  }
}

export interface GameWithStats extends Game {
  history: HistoryPoint[]
  recorded: number
  change: number
}

export function withStats(g: Game): GameWithStats {
  const { points, recorded } = getHistory(g)
  return { ...g, history: points, recorded, change: change24h(points) }
}

export function useDashboard() {
  const [mode, setModeState] = useState<DataMode>(() => readStore<DataMode>(MODE_KEY, 'ornek'))
  const [watchIds, setWatchIds] = useState<number[]>(() => readStore<number[]>(WATCH_KEY, DEFAULT_WATCHLIST))
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | undefined>()
  const [usedMode, setUsedMode] = useState<DataMode>('ornek')
  const [updatedAt, setUpdatedAt] = useState<number>(Date.now())
  const reqId = useRef(0)
  const hasData = useRef(false)

  const refresh = useCallback(
    async (silent = false) => {
      const id = ++reqId.current
      if (!silent) setLoading(true)
      const res = await loadGames(watchIds, mode)
      if (id !== reqId.current) return
      setGames(res.data)
      hasData.current = true
      setUsedMode(res.usedMode)
      setError(res.error)
      setUpdatedAt(Date.now())
      setLoading(false)
    },
    [watchIds, mode],
  )

  useEffect(() => {
    // İlk yüklemede iskelet gösterilir; sonraki liste değişikliklerinde mevcut kartlar yerinde kalır
    void refresh(hasData.current)
  }, [refresh])

  // Otomatik yenileme: örnek modda 5 sn'de bir küçük dalgalanma, canlı modda 60 sn'de bir API
  useEffect(() => {
    // Canlı mod başarısız olduysa API'yi yormamak için 30 sn'de bir yeniden denenir
    const interval = mode === 'canli' ? (usedMode === 'canli' ? 60_000 : 30_000) : 5_000
    const timer = setInterval(() => {
      if (document.hidden) return
      if (usedMode === 'ornek') tickMockPlayers()
      void refresh(true)
    }, interval)
    return () => clearInterval(timer)
  }, [mode, usedMode, refresh])

  const setMode = useCallback((m: DataMode) => {
    hasData.current = false
    setModeState(m)
    writeStore(MODE_KEY, m)
  }, [])

  const follow = useCallback((universeId: number) => {
    setWatchIds((ids) => {
      if (ids.includes(universeId)) return ids
      const next = [universeId, ...ids]
      writeStore(WATCH_KEY, next)
      return next
    })
  }, [])

  const unfollow = useCallback((universeId: number) => {
    setWatchIds((ids) => {
      const next = ids.filter((i) => i !== universeId)
      writeStore(WATCH_KEY, next)
      return next
    })
  }, [])

  const stats = useMemo(() => games.map(withStats), [games])

  return { mode, setMode, usedMode, error, loading, games: stats, watchIds, follow, unfollow, refresh, updatedAt }
}
