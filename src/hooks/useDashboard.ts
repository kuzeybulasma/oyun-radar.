import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KEYS, readStore, writeStore } from '../lib/storage'
import {
  change24h,
  detectProxy,
  getCatalogStatus,
  getHistory,
  initCatalog,
  loadGames,
  loadGems,
  loadStudio,
  tickMockPlayers,
  type CatalogStatus,
  type DataMode,
} from '../services/multiPlatformApi'
import type { Game, HistoryPoint, StudioGame } from '../types/game'

const DEFAULT_WATCHLIST = [
  'roblox:7436755782',
  'steam:730',
  'roblox:994732206',
  'steam:570',
  'roblox:7326934954',
  'steam:252490',
  'roblox:5203828273',
  'steam:1086940',
]

export interface GameWithStats extends Game {
  history: HistoryPoint[]
  recorded: number
  change: number
}

export function withStats(g: Game): GameWithStats {
  const { points, recorded } = getHistory(g)
  return { ...g, history: points, recorded, change: change24h(points) }
}

/** Eski sürümün sayısal Roblox kimliklerini yeni biçime taşır */
function initialWatchlist(): string[] {
  const current = readStore<string[] | null>(KEYS.watchlist, null)
  if (current) return current
  const legacy = readStore<number[] | null>(KEYS.legacyWatchlist, null)
  if (legacy?.length) {
    const migrated = [...new Set([...legacy.map((n) => `roblox:${n}`), ...DEFAULT_WATCHLIST])]
    writeStore(KEYS.watchlist, migrated)
    return migrated
  }
  return DEFAULT_WATCHLIST
}

export function useDashboard(studioList: StudioGame[]) {
  const [mode, setModeState] = useState<DataMode>(() => readStore<DataMode>(KEYS.mode, 'oto'))
  const [watchIds, setWatchIds] = useState<string[]>(initialWatchlist)
  const [games, setGames] = useState<Game[]>([])
  const [gems, setGems] = useState<Game[]>([])
  const [studio, setStudio] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [gemsLoading, setGemsLoading] = useState(true)
  const [live, setLive] = useState(false)
  const [proxy, setProxy] = useState<boolean | null>(null)
  const [error, setError] = useState<string | undefined>()
  const [updatedAt, setUpdatedAt] = useState(Date.now())
  const [catalog, setCatalog] = useState<CatalogStatus>(getCatalogStatus)
  /** Katalog yüklendiğinde artar; yükleyicileri yeniden tetikler */
  const [catalogVersion, setCatalogVersion] = useState(0)
  const reqId = useRef(0)
  const hasData = useRef(false)

  useEffect(() => {
    void detectProxy().then(setProxy)
    void initCatalog().then((status) => {
      setCatalog(status)
      if (status.counts.roblox + status.counts.steam > 0) setCatalogVersion((v) => v + 1)
    })
  }, [])

  const refresh = useCallback(
    async (silent = false) => {
      const id = ++reqId.current
      if (!silent) setLoading(true)
      const res = await loadGames(watchIds, mode)
      if (id !== reqId.current) return
      setGames(res.data)
      setLive(res.live)
      setError(res.error)
      setUpdatedAt(Date.now())
      setLoading(false)
      hasData.current = true
    },
    // catalogVersion: katalog geldiğinde listeyi gerçek verilerle yenile
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [watchIds, mode, catalogVersion],
  )

  useEffect(() => {
    // İlk yüklemede iskelet; sonraki liste değişikliklerinde kartlar yerinde kalır
    void refresh(hasData.current)
  }, [refresh])

  const refreshGems = useCallback(
    async (silent = false) => {
      if (!silent) setGemsLoading(true)
      const res = await loadGems(mode)
      setGems(res.data)
      setGemsLoading(false)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, catalogVersion],
  )
  useEffect(() => {
    void refreshGems(false)
  }, [refreshGems])

  useEffect(() => {
    let cancelled = false
    void loadStudio(studioList, mode).then((res) => {
      if (!cancelled) setStudio(res.data)
    })
    return () => {
      cancelled = true
    }
  }, [studioList, mode])

  // Otomatik yenileme: örnek veride 5 sn'de bir küçük dalgalanma, canlıda 60 sn'de bir API çağrısı
  useEffect(() => {
    const interval = live ? 60_000 : mode === 'canli' ? 30_000 : 5_000
    const timer = setInterval(() => {
      if (document.hidden) return
      if (!live) tickMockPlayers()
      void refresh(true)
      void refreshGems(true)
    }, interval)
    return () => clearInterval(timer)
  }, [live, mode, refresh, refreshGems])

  const setMode = useCallback((m: DataMode) => {
    hasData.current = false
    setModeState(m)
    writeStore(KEYS.mode, m)
    if (m !== 'ornek') void detectProxy(true).then(setProxy)
  }, [])

  const follow = useCallback((id: string) => {
    setWatchIds((ids) => {
      if (ids.includes(id)) return ids
      const next = [id, ...ids]
      writeStore(KEYS.watchlist, next)
      return next
    })
  }, [])

  const unfollow = useCallback((id: string) => {
    setWatchIds((ids) => {
      const next = ids.filter((i) => i !== id)
      writeStore(KEYS.watchlist, next)
      return next
    })
  }, [])

  const stats = useMemo(() => games.map(withStats), [games])
  const gemStats = useMemo(() => gems.map(withStats), [gems])
  const studioStats = useMemo(() => studio.map(withStats), [studio])

  return {
    mode,
    setMode,
    live,
    proxy,
    error,
    loading,
    gemsLoading,
    updatedAt,
    games: stats,
    gems: gemStats,
    studio: studioStats,
    watchIds,
    follow,
    unfollow,
    refresh,
    catalog,
    catalogVersion,
  }
}
