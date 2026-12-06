/** Desteklenen platformlar. Yeni platform: buraya ekle, services/multiPlatformApi.ts içinde sağlayıcısını yaz. */
export type PlatformId = 'roblox' | 'steam'

/** mock: yerleşik örnek set · catalog: indirilmiş gerçek veri anlık görüntüsü · live: canlı API · studio: kullanıcının kendi oyunu */
export type DataSource = 'mock' | 'catalog' | 'live' | 'studio'

export type CoverTheme =
  | 'garden'
  | 'pirate'
  | 'town'
  | 'pets'
  | 'fashion'
  | 'gems'
  | 'mystery'
  | 'tower'
  | 'doors'
  | 'forest'
  | 'heist'
  | 'arena'
  | 'boat'
  | 'pizza'
  | 'storm'
  | 'shooter'
  | 'strategy'
  | 'rpg'
  | 'sandbox'
  | 'space'
  | 'farm'
  | 'hero'
  | 'generic'

/**
 * Platformdan bağımsız oyun modeli.
 * id biçimi: `roblox:<universeId>`, `roblox:p<placeId>` (henüz universe'e çözülmemiş),
 * `steam:<appId>`, `studio:<uuid>`.
 */
export interface Game {
  id: string
  platform: PlatformId
  /** Roblox universeId ya da Steam appId (bilinmiyorsa 0) */
  externalId: number
  /** Roblox root Place ID */
  placeId?: number
  name: string
  creator: string
  creatorVerified: boolean
  genre: string
  description: string
  playing: number
  /** Roblox: toplam ziyaret · Steam: toplam inceleme */
  reach: number
  upVotes: number
  downVotes: number
  favorites?: number
  maxPlayers?: number
  created?: string
  /** Steam mağazasının biçimlendirilmiş çıkış tarihi */
  releaseText?: string
  updated?: string
  price?: string
  metacritic?: number
  iconUrl?: string
  cover: CoverTheme
  source: DataSource
  /** Son 30 gündeki genel eğilim (-0.4 … +0.6); sentetik geçmiş için */
  trendHint?: number
  /** Oyunu açan bağlantı */
  url: string
}

export interface HistoryPoint {
  /** Unix ms */
  t: number
  playing: number
}

export type RangeKey = '24s' | '7g' | '30g'
export type SortKey = 'populer' | 'yukselen' | 'begeni'
export type ViewTab = 'tumu' | 'roblox' | 'steam' | 'studyo' | 'cevherler'

export interface SearchSuggestion {
  id: string
  platform: PlatformId
  externalId: number
  name: string
  creator: string
  playing?: number
  iconUrl?: string
  cover: CoverTheme
}

export interface GameProvider {
  platform: PlatformId
  label: string
  /** ids: Roblox için `roblox:` önekli kimlikler, Steam için `steam:` önekli */
  getGames(ids: string[]): Promise<Game[]>
  search(query: string): Promise<SearchSuggestion[]>
}

/* ---------- Hidden Gems ---------- */

export type GemTag = 'Oynanış Odaklı' | '3D Simülasyon' | 'Kısa Oturumluk' | 'Aksiyon / Macera' | 'Gizli Kalmış Efsane'

export interface HiddenGem {
  placeId: number
  name: string
  creator: string
  genre: string
  cover: CoverTheme
  playing: number
  visits: number
  likeRatio: number
  tags: GemTag[]
  badges: string[]
  why: string
  trendHint: number
}

/* ---------- Benim Stüdyom ---------- */

export type StudioStatus = 'yayinda' | 'beta' | 'gelistirme'

export interface StudioGame {
  id: string
  name: string
  placeId?: number
  universeId?: number
  genre: string
  /** data: URI (yüklenen görsel) ya da https adresi */
  thumb?: string
  playing: number
  visits: number
  /** 0–100 */
  likeRatio: number
  maxPlayers: number
  updated: string
  status: StudioStatus
  description: string
}
