/** Desteklenen platformlar. Yeni platform eklemek için buraya ekleyip services/providers altında sağlayıcı yazmak yeterli. */
export type PlatformId = 'roblox' | 'steam' | 'fortnite'

export type Genre =
  | 'Simülasyon'
  | 'Macera'
  | 'Rol Yapma'
  | 'Evcil Hayvan'
  | 'Moda'
  | 'Gizem'
  | 'Parkur'
  | 'Korku'
  | 'Hayatta Kalma'
  | 'Aksiyon'
  | 'Nişancı'
  | 'Diğer'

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
  | 'generic'

export interface Game {
  /** Uygulama içi benzersiz anahtar: `${platform}-${universeId}` */
  id: string
  platform: PlatformId
  universeId: number
  rootPlaceId: number
  name: string
  creator: string
  creatorVerified: boolean
  genre: Genre
  description: string
  playing: number
  visits: number
  favorites: number
  upVotes: number
  downVotes: number
  maxPlayers: number
  created: string
  updated: string
  /** Canlı API'den gelen ikon adresi. Yoksa uygulama özgün SVG kapak çizer. */
  iconUrl?: string
  cover: CoverTheme
  /** Verinin kaynağı: örnek set mi, canlı API mi */
  source: 'mock' | 'live'
}

export interface HistoryPoint {
  /** Unix ms */
  t: number
  playing: number
}

export type RangeKey = '24s' | '7g' | '30g'

export type SortKey = 'populer' | 'yukselen' | 'begeni'

export interface SearchSuggestion {
  universeId: number
  rootPlaceId: number
  name: string
  creator: string
  playing: number
  iconUrl?: string
  cover: CoverTheme
  source: 'mock' | 'live'
}

/** Her platform sağlayıcısının uyması gereken sözleşme. */
export interface GameProvider {
  platform: PlatformId
  label: string
  getGames(universeIds: number[]): Promise<Game[]>
  search(query: string): Promise<SearchSuggestion[]>
  resolvePlaceId(placeId: number): Promise<number | null>
}
