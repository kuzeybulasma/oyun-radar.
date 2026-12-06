import type { CoverTheme, Game, PlatformId } from '../types/game'

/**
 * İndirilmiş katalog (public/data/*.json)
 * ---------------------------------------
 * scripts/fetch-catalog.mjs ya da GitHub Actions iş akışı Roblox ve Steam'den gerçek oyun verilerini
 * indirip public/data/ altına yazar. Uygulama açılışta bu dosyaları okur; dosya yoksa yerleşik
 * örnek veriyle çalışmaya devam eder.
 */

export interface CatalogRecord {
  id: string
  name: string
  creator: string
  verified?: boolean
  genre: string
  playing: number
  reach: number
  upVotes: number
  downVotes: number
  favorites?: number
  maxPlayers?: number
  placeId?: number
  created?: string
  updated?: string
  price?: string
  owners?: string
  iconUrl?: string
  description?: string
}

export interface CatalogMeta {
  roblox?: { count: number; generatedAt: string }
  steam?: { count: number; generatedAt: string; ccu?: string }
}

const BASE = './data/'

const COVER_BY_GENRE: [RegExp, CoverTheme][] = [
  [/korku/i, 'doors'],
  [/hayatta/i, 'forest'],
  [/nişancı/i, 'shooter'],
  [/parkur/i, 'tower'],
  [/rol yapma/i, 'rpg'],
  [/simülasyon/i, 'garden'],
  [/macera/i, 'pirate'],
  [/aksiyon/i, 'heist'],
  [/spor|yarış/i, 'arena'],
  [/strateji/i, 'strategy'],
  [/bulmaca|gizem/i, 'mystery'],
  [/parti|gündelik/i, 'pets'],
  [/sosyal/i, 'town'],
  [/çok oyunculu/i, 'hero'],
  [/bağımsız/i, 'sandbox'],
]

function coverFor(genre: string): CoverTheme {
  for (const [re, c] of COVER_BY_GENRE) if (re.test(genre)) return c
  return 'generic'
}

export function recordToGame(r: CatalogRecord): Game | null {
  const [platform, key] = r.id.split(':') as [PlatformId, string]
  const externalId = Number(key)
  if ((platform !== 'roblox' && platform !== 'steam') || !externalId || !r.name) return null
  return {
    id: r.id,
    platform,
    externalId,
    placeId: r.placeId,
    name: r.name,
    creator: r.creator || 'Bilinmiyor',
    creatorVerified: Boolean(r.verified),
    genre: r.genre || 'Diğer',
    description: r.description ?? '',
    playing: r.playing || 0,
    reach: r.reach || 0,
    upVotes: r.upVotes || 0,
    downVotes: r.downVotes || 0,
    favorites: r.favorites,
    maxPlayers: r.maxPlayers,
    created: r.created,
    updated: r.updated,
    price: r.price,
    iconUrl: r.iconUrl,
    cover: coverFor(r.genre || ''),
    source: 'catalog',
    url: platform === 'roblox' ? (r.placeId ? `https://www.roblox.com/games/${r.placeId}` : '') : `https://store.steampowered.com/app/${externalId}`,
  }
}

async function fetchJson<T>(file: string): Promise<T | null> {
  try {
    const res = await fetch(BASE + file, { cache: 'no-cache' })
    // Statik barındırıcılar eksik dosya için HTML (ör. 404.html) döndürebilir
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export interface LoadedCatalog {
  meta: CatalogMeta
  games: Game[]
}

let promise: Promise<LoadedCatalog> | null = null

/** Katalog dosyalarını bir kez yükler (sonraki çağrılar aynı sonucu paylaşır) */
export function loadCatalogFiles(): Promise<LoadedCatalog> {
  if (!promise) {
    promise = (async () => {
      const [meta, roblox, steam] = await Promise.all([
        fetchJson<CatalogMeta>('catalog-meta.json'),
        fetchJson<CatalogRecord[]>('roblox-catalog.json'),
        fetchJson<CatalogRecord[]>('steam-catalog.json'),
      ])
      const games = [...(Array.isArray(roblox) ? roblox : []), ...(Array.isArray(steam) ? steam : [])]
        .map(recordToGame)
        .filter((g): g is Game => g !== null)
      return { meta: meta ?? {}, games }
    })()
  }
  return promise
}
