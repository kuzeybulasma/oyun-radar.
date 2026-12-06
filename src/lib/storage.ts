/** localStorage erişimi: gizli sekme ya da kapalı depolamada sessizce bellekte çalışmaya devam eder. */
export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeStore(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const KEYS = {
  watchlist: 'oyunradar:izleme-v2',
  legacyWatchlist: 'oyunradar:izleme-listesi',
  mode: 'oyunradar:veri-modu-v2',
  studio: 'oyunradar:studyo',
  tab: 'oyunradar:sekme',
  cache: 'oyunradar:oyun-onbellek-v2',
  snapshot: 'oyunradar:olcum-v2:',
} as const
