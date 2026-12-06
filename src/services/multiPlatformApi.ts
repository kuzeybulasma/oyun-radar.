import { generateHistory } from '../data/history'
import { hiddenGems } from '../data/hiddenGems'
import { robloxGames } from '../data/robloxGames'
import { steamGames, steamHeader } from '../data/steamGames'
import { KEYS, readStore, writeStore } from '../lib/storage'
import { loadCatalogFiles, type CatalogMeta } from './catalog'
import type {
  CoverTheme,
  Game,
  GameProvider,
  GemTag,
  HiddenGem,
  HistoryPoint,
  PlatformId,
  SearchSuggestion,
  StudioGame,
} from '../types/game'

/**
 * Çoklu platform servis katmanı
 * ------------------------------
 * Tarayıcı, Roblox ve Steam API'lerine CORS nedeniyle doğrudan istek atamaz.
 * Tüm istekler aynı origin üzerindeki proxy'ye gider (bkz. vite.config.ts, server/proxy.mjs):
 *
 *   /api/health                 -> proxy ayakta mı? { ok: true }
 *   /api/roblox/games/...       -> https://games.roblox.com/...
 *   /api/roblox/thumbnails/...  -> https://thumbnails.roblox.com/...
 *   /api/roblox/apis/...        -> https://apis.roblox.com/...
 *   /api/steam/api/...          -> https://api.steampowered.com/...
 *   /api/steam/store/...        -> https://store.steampowered.com/...
 *
 * Kullanılan Steam uç noktaları anahtar istemez. Proxy, STEAM_API_KEY ortam değişkeni
 * tanımlıysa api.steampowered.com isteklerine anahtarı kendisi ekler (tarayıcıya hiç gelmez).
 *
 * "Otomatik" modda uygulama açılışta /api/health'i yoklar: proxy varsa canlı veriye,
 * yoksa sessizce örnek veriye geçer.
 */
const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? './api'
const TIMEOUT_MS = 8000

export type DataMode = 'oto' | 'ornek' | 'canli'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function getJson<T>(path: string, timeout = TIMEOUT_MS): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    if (!res.ok) throw new ApiError(`İstek başarısız (${res.status})`, res.status)
    if (!(res.headers.get('content-type') ?? '').includes('json')) throw new ApiError('Proxy JSON döndürmedi', 502)
    return (await res.json()) as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError('Sunucuya ulaşılamadı', 0)
  } finally {
    clearTimeout(timer)
  }
}

/* ---------- Proxy algılama ---------- */

let healthPromise: Promise<boolean> | null = null

export function detectProxy(force = false): Promise<boolean> {
  if (!healthPromise || force) {
    healthPromise = getJson<{ ok?: boolean }>('/health', 3000)
      .then((r) => r.ok === true)
      .catch(() => false)
  }
  return healthPromise
}

async function wantsLive(mode: DataMode) {
  if (mode === 'ornek') return false
  if (mode === 'canli') return true
  return detectProxy()
}

/* ---------- Yardımcılar ---------- */

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

function parseId(id: string): { platform: PlatformId | 'studio'; key: string } {
  const [platform, key = ''] = id.split(':')
  return { platform: platform as PlatformId | 'studio', key }
}

const genreTable: [RegExp, string, CoverTheme][] = [
  [/horror|korku/i, 'Korku', 'doors'],
  [/surviv|hayatta/i, 'Hayatta Kalma', 'forest'],
  [/shoot|fps|nişan/i, 'Nişancı', 'shooter'],
  [/obby|platform|parkour|parkur/i, 'Parkur', 'tower'],
  [/roleplay|avatar|town|city|life|rol yapma|rpg/i, 'Rol Yapma', 'town'],
  [/fashion|dress|moda/i, 'Moda', 'fashion'],
  [/pet|evcil/i, 'Evcil Hayvan', 'pets'],
  [/simulat|tycoon|farm|garden|simülasyon/i, 'Simülasyon', 'garden'],
  [/strateg/i, 'Strateji', 'strategy'],
  [/sandbox/i, 'Sandbox', 'sandbox'],
  [/adventure|fighting|battle|macera/i, 'Macera', 'pirate'],
  [/action|sport|racing|aksiyon|yarış/i, 'Aksiyon', 'heist'],
  [/mystery|puzzle|party|bulmaca/i, 'Gizem', 'mystery'],
]

export function mapGenre(...labels: (string | undefined)[]): { genre: string; cover: CoverTheme } {
  const text = labels.filter(Boolean).join(' ')
  for (const [re, genre, cover] of genreTable) if (re.test(text)) return { genre, cover }
  return { genre: 'Diğer', cover: 'generic' }
}

export function robloxUrl(placeId?: number) {
  return placeId ? `https://www.roblox.com/games/${placeId}` : ''
}

/* ====================================================================== */
/*  ROBLOX                                                                */
/* ====================================================================== */

interface RbxGame {
  id: number
  rootPlaceId: number
  name: string
  description: string | null
  creator: { name: string; hasVerifiedBadge?: boolean }
  playing: number | null
  visits: number
  maxPlayers: number
  created: string
  updated: string
  favoritedCount: number
  genre?: string
  genre_l1?: string
}
interface RbxVotes {
  id: number
  upVotes: number
  downVotes: number
}
interface RbxThumb {
  targetId: number
  imageUrl: string | null
}
interface RbxOmniContent {
  universeId?: number
  rootPlaceId?: number
  name?: string
  creatorName?: string
  playerCount?: number
}

const placeCache = new Map<number, number | null>()

export async function resolvePlaceId(placeId: number): Promise<number | null> {
  if (placeCache.has(placeId)) return placeCache.get(placeId) ?? null
  const res = await getJson<{ universeId: number | null }>(`/roblox/apis/universes/v1/places/${placeId}/universe`)
  placeCache.set(placeId, res.universeId ?? null)
  return res.universeId ?? null
}

async function robloxThumbs(universeIds: number[], size = '256x256') {
  if (!universeIds.length) return new Map<number, string | undefined>()
  const res = await getJson<{ data: RbxThumb[] }>(
    `/roblox/thumbnails/v1/games/icons?universeIds=${universeIds.join(',')}&returnPolicy=PlaceHolder&size=${size}&format=Png&isCircular=false`,
  ).catch(() => ({ data: [] as RbxThumb[] }))
  return new Map(res.data.map((t) => [t.targetId, t.imageUrl ?? undefined]))
}

async function robloxByUniverse(universeIds: number[]): Promise<Game[]> {
  const ids = [...new Set(universeIds)].filter((n) => Number.isFinite(n) && n > 0)
  const out: Game[] = []
  for (const part of chunk(ids, 50)) {
    const q = part.join(',')
    const [games, votes, thumbs] = await Promise.all([
      getJson<{ data: RbxGame[] }>(`/roblox/games/v1/games?universeIds=${q}`),
      getJson<{ data: RbxVotes[] }>(`/roblox/games/v1/games/votes?universeIds=${q}`).catch(() => ({ data: [] as RbxVotes[] })),
      robloxThumbs(part),
    ])
    const voteMap = new Map(votes.data.map((v) => [v.id, v]))
    for (const g of games.data) {
      const v = voteMap.get(g.id)
      const { genre, cover } = mapGenre(g.genre_l1, g.genre, g.name)
      out.push({
        id: `roblox:${g.id}`,
        platform: 'roblox',
        externalId: g.id,
        placeId: g.rootPlaceId,
        name: g.name,
        creator: g.creator?.name ?? 'Bilinmiyor',
        creatorVerified: Boolean(g.creator?.hasVerifiedBadge),
        genre,
        description: g.description ?? '',
        playing: g.playing ?? 0,
        reach: g.visits,
        favorites: g.favoritedCount,
        upVotes: v?.upVotes ?? 0,
        downVotes: v?.downVotes ?? 0,
        maxPlayers: g.maxPlayers,
        created: g.created,
        updated: g.updated,
        iconUrl: thumbs.get(g.id),
        cover,
        source: 'live',
        url: robloxUrl(g.rootPlaceId),
      })
    }
  }
  return out
}

export const robloxProvider: GameProvider = {
  platform: 'roblox',
  label: 'Roblox',

  /** `roblox:<universeId>` ve `roblox:p<placeId>` kimliklerini birlikte çözer; sonuçlar istenen kimlikle döner */
  async getGames(ids) {
    const wanted = new Map<number, string[]>()
    await Promise.all(
      ids.map(async (id) => {
        const { key } = parseId(id)
        const universe = key.startsWith('p') ? await resolvePlaceId(Number(key.slice(1))).catch(() => null) : Number(key)
        if (!universe) return
        wanted.set(universe, [...(wanted.get(universe) ?? []), id])
      }),
    )
    const games = await robloxByUniverse([...wanted.keys()])
    return games.flatMap((g) => (wanted.get(g.externalId) ?? [g.id]).map((id) => ({ ...g, id })))
  },

  async search(query) {
    const q = query.trim()
    const n = Number(q)
    if (Number.isInteger(n) && n > 0) {
      // Önce Place ID, olmazsa Universe ID olarak dene
      const fromPlace = await resolvePlaceId(n).catch(() => null)
      const games = await robloxByUniverse([fromPlace ?? n]).catch(() => [])
      return games.map(toSuggestion)
    }
    const res = await getJson<{ searchResults?: { contentGroupType?: string; contents?: RbxOmniContent[] }[] }>(
      `/roblox/apis/search-api/omni-search?searchQuery=${encodeURIComponent(q)}&sessionId=${crypto.randomUUID()}&pageType=all`,
    )
    const contents = (res.searchResults ?? [])
      .filter((g) => (g.contentGroupType ?? '').toLowerCase() === 'game')
      .flatMap((g) => g.contents ?? [])
      .filter((c): c is RbxOmniContent & { universeId: number } => typeof c.universeId === 'number')
      .slice(0, 6)
    const thumbs = await robloxThumbs(
      contents.map((c) => c.universeId),
      '150x150',
    )
    return contents.map((c) => ({
      id: `roblox:${c.universeId}`,
      platform: 'roblox' as const,
      externalId: c.universeId,
      name: c.name ?? 'Adsız oyun',
      creator: c.creatorName ?? 'Bilinmiyor',
      playing: c.playerCount,
      iconUrl: thumbs.get(c.universeId),
      cover: mapGenre(c.name).cover,
    }))
  },
}

/* ====================================================================== */
/*  STEAM                                                                 */
/* ====================================================================== */

interface SteamAppDetails {
  success: boolean
  data?: {
    name: string
    developers?: string[]
    publishers?: string[]
    genres?: { description: string }[]
    short_description?: string
    header_image?: string
    is_free?: boolean
    price_overview?: { final_formatted: string }
    metacritic?: { score: number }
    release_date?: { date: string; coming_soon: boolean }
  }
}
interface SteamReviewSummary {
  query_summary?: { total_positive: number; total_negative: number; total_reviews: number }
}

async function steamPlayers(appId: number) {
  const res = await getJson<{ response: { player_count?: number; result: number } }>(
    `/steam/api/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appId}`,
  )
  return res.response.player_count ?? 0
}

async function steamOne(appId: number): Promise<Game | null> {
  const [details, players, reviews] = await Promise.all([
    getJson<Record<string, SteamAppDetails>>(`/steam/store/api/appdetails?appids=${appId}&l=turkish&cc=us`),
    steamPlayers(appId).catch(() => 0),
    getJson<SteamReviewSummary>(`/steam/store/appreviews/${appId}?json=1&language=all&purchase_type=all&num_per_page=0`).catch(
      () => ({}) as SteamReviewSummary,
    ),
  ])
  const d = details[String(appId)]
  if (!d?.success || !d.data) return null
  const info = d.data
  const { genre, cover } = mapGenre(info.genres?.map((g) => g.description).join(' '), info.name)
  const pos = reviews.query_summary?.total_positive ?? 0
  const neg = reviews.query_summary?.total_negative ?? 0
  return {
    id: `steam:${appId}`,
    platform: 'steam',
    externalId: appId,
    name: info.name,
    creator: info.developers?.[0] ?? info.publishers?.[0] ?? 'Bilinmiyor',
    creatorVerified: false,
    genre: info.genres?.[0]?.description ?? genre,
    description: info.short_description ?? '',
    playing: players,
    reach: pos + neg,
    upVotes: pos,
    downVotes: neg,
    releaseText: info.release_date?.date,
    price: info.is_free ? 'Ücretsiz' : info.price_overview?.final_formatted,
    metacritic: info.metacritic?.score,
    iconUrl: info.header_image ?? steamHeader(appId),
    cover,
    source: 'live',
    url: `https://store.steampowered.com/app/${appId}`,
  }
}

export const steamProvider: GameProvider = {
  platform: 'steam',
  label: 'Steam',

  async getGames(ids) {
    const appIds = [...new Set(ids.map((id) => Number(parseId(id).key)).filter((n) => n > 0))]
    const out: Game[] = []
    // Steam mağaza API'si hız sınırına duyarlı: aynı anda en fazla 4 istek
    for (const part of chunk(appIds, 4)) {
      const res = await Promise.all(part.map((a) => steamOne(a).catch(() => null)))
      out.push(...res.filter((g): g is Game => g !== null))
    }
    if (!out.length && appIds.length) throw new ApiError('Steam verisi alınamadı', 502)
    return out
  },

  async search(query) {
    const q = query.trim()
    const n = Number(q)
    if (Number.isInteger(n) && n > 0) {
      const g = await steamOne(n).catch(() => null)
      return g ? [toSuggestion(g)] : []
    }
    const res = await getJson<{ items?: { id: number; name: string; tiny_image?: string }[] }>(
      `/steam/store/api/storesearch/?term=${encodeURIComponent(q)}&l=turkish&cc=us`,
    )
    return (res.items ?? []).slice(0, 6).map((i) => ({
      id: `steam:${i.id}`,
      platform: 'steam' as const,
      externalId: i.id,
      name: i.name,
      creator: 'Steam',
      iconUrl: steamHeader(i.id),
      cover: mapGenre(i.name).cover,
    }))
  },
}

/* ====================================================================== */
/*  ÖRNEK VERİ                                                            */
/* ====================================================================== */

export function gemToGame(gem: HiddenGem): Game {
  const votes = Math.round(gem.visits * 0.0012)
  return {
    id: `roblox:p${gem.placeId}`,
    platform: 'roblox',
    externalId: 0,
    placeId: gem.placeId,
    name: gem.name,
    creator: gem.creator,
    creatorVerified: false,
    genre: gem.genre,
    description: gem.why,
    playing: gem.playing,
    reach: gem.visits,
    favorites: Math.round(gem.visits * 0.004),
    upVotes: Math.round(votes * (gem.likeRatio / 100)),
    downVotes: Math.round(votes * (1 - gem.likeRatio / 100)),
    maxPlayers: 12,
    cover: gem.cover,
    source: 'mock',
    trendHint: gem.trendHint,
    url: robloxUrl(gem.placeId),
  }
}

export function studioToGame(s: StudioGame): Game {
  const votes = Math.max(10, Math.round(s.visits * 0.02))
  return {
    id: `studio:${s.id}`,
    platform: 'roblox',
    externalId: s.universeId ?? 0,
    placeId: s.placeId,
    name: s.name,
    creator: 'Benim Stüdyom',
    creatorVerified: false,
    genre: s.genre,
    description: s.description,
    playing: s.playing,
    reach: s.visits,
    favorites: Math.round(s.visits * 0.03),
    upVotes: Math.round(votes * (s.likeRatio / 100)),
    downVotes: Math.round(votes * (1 - s.likeRatio / 100)),
    maxPlayers: s.maxPlayers,
    updated: s.updated,
    iconUrl: s.thumb,
    cover: mapGenre(s.genre).cover,
    source: 'studio',
    trendHint: 0.15,
    url: robloxUrl(s.placeId),
  }
}

/** Örnek ve katalog verisi tek bir bellek içi depoda tutulur; örnek modda sayılar hafifçe dalgalanır */
const mockState = new Map<string, Game>(
  [...robloxGames, ...steamGames, ...hiddenGems.map(gemToGame)].map((g) => [g.id, { ...g }]),
)
/** Arama için önceden normalleştirilmiş metinler */
const searchText = new Map<string, string>()

export function tickMockPlayers() {
  for (const g of mockState.values()) {
    // Katalogdaki gerçek ölçümler oynatılmaz; yalnızca yerleşik örnek veriler dalgalanır
    if (g.source !== 'mock') continue
    g.playing = Math.max(0, Math.round(g.playing * (1 + (Math.random() - 0.48) * 0.012)))
    if (g.platform === 'roblox') g.reach += Math.round(g.playing * 0.0009)
  }
}

function normalize(s: string) {
  return s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
}

function textOf(g: Game) {
  let t = searchText.get(g.id)
  if (t === undefined) {
    t = `${normalize(g.name)} ${normalize(g.creator)}`
    searchText.set(g.id, t)
  }
  return t
}

function toSuggestion(g: Game): SearchSuggestion {
  return {
    id: g.id,
    platform: g.platform,
    externalId: g.externalId,
    name: g.name,
    creator: g.creator,
    playing: g.playing,
    iconUrl: g.iconUrl,
    cover: g.cover,
  }
}

/* ---------- İndirilmiş katalog ---------- */

let catalogMeta: CatalogMeta = {}
let catalogCount: Record<PlatformId, number> = { roblox: 0, steam: 0 }

export interface CatalogStatus {
  meta: CatalogMeta
  counts: Record<PlatformId, number>
}

/** public/data altındaki katalog dosyalarını yükler; yoksa yerleşik örnek veriyle devam edilir */
export async function initCatalog(): Promise<CatalogStatus> {
  const { meta, games } = await loadCatalogFiles()
  if (games.length) {
    catalogMeta = meta
    catalogCount = { roblox: 0, steam: 0 }
    for (const g of games) {
      // Yerleşik seçkinin açıklama ve kapağı korunur, sayılar katalogdan gelir
      const prev = mockState.get(g.id)
      mockState.set(g.id, prev && prev.source === 'mock' ? { ...g, description: prev.description || g.description, cover: prev.cover, trendHint: prev.trendHint } : g)
      searchText.delete(g.id)
      catalogCount[g.platform]++
    }
    deriveGems()
  }
  return getCatalogStatus()
}

export function getCatalogStatus(): CatalogStatus {
  return { meta: catalogMeta, counts: { ...catalogCount } }
}

/* ---------- Hidden Gems meta verisi (seçki + katalogdan türetilen) ---------- */

export interface GemInfo {
  tags: GemTag[]
  badges: string[]
  curated: boolean
}

export const gemMeta = new Map<string, GemInfo>(hiddenGems.map((g) => [`roblox:p${g.placeId}`, { tags: g.tags, badges: g.badges, curated: true }]))
let derivedGemIds: string[] = []

function inferGem(g: Game): GemInfo {
  const ratio = likeRatio(g)
  const tags = new Set<GemTag>()
  if (/parkur|parti|spor|yarış/i.test(g.genre)) tags.add('Kısa Oturumluk')
  if (/simülasyon|sosyal|rol yapma/i.test(g.genre)) tags.add('3D Simülasyon')
  if (/aksiyon|macera|nişancı|korku|hayatta/i.test(g.genre)) tags.add('Aksiyon / Macera')
  const age = g.created ? (Date.now() - new Date(g.created).getTime()) / (365 * 86_400_000) : 0
  if (age >= 5 && ratio >= 92) tags.add('Gizli Kalmış Efsane')
  if (ratio >= 93 || !tags.size) tags.add('Oynanış Odaklı')
  const badges: string[] = []
  if (ratio >= 95) badges.push('Çok Sevilen')
  if (g.updated && Date.now() - new Date(g.updated).getTime() < 14 * 86_400_000) badges.push('Yeni Güncellendi')
  if (g.reach && (g.favorites ?? 0) / g.reach > 0.008) badges.push('Sadık Topluluk')
  if (g.playing < 500) badges.push('Keşfedilmemiş')
  if (/parkur/i.test(g.genre) && badges.length < 2) badges.push('Hızlı Aksiyon')
  if (!badges.length) badges.push('Yüksek Beğeni')
  return { tags: [...tags], badges: badges.slice(0, 2), curated: false }
}

/** Katalogdan otomatik cevher seçimi: %90+ beğeni, yeterli oy, henüz kalabalıklaşmamış */
function deriveGems() {
  const picks = [...mockState.values()]
    .filter((g) => g.platform === 'roblox' && g.source === 'catalog' && !gemMeta.get(g.id)?.curated)
    .filter((g) => {
      const votes = g.upVotes + g.downVotes
      return likeRatio(g) >= 90 && votes >= 300 && g.playing >= 30 && g.playing <= 20_000
    })
    .sort((a, b) => likeRatio(b) * Math.log10(b.upVotes + b.downVotes) - likeRatio(a) * Math.log10(a.upVotes + a.downVotes))
    .slice(0, 60)
  derivedGemIds = picks.map((g) => g.id)
  for (const g of picks) gemMeta.set(g.id, inferGem(g))
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function mockGetGames(ids: string[]): Game[] {
  return ids.map((id) => mockState.get(id)).filter((g): g is Game => Boolean(g)).map((g) => ({ ...g }))
}

export async function mockSearch(query: string, platform?: PlatformId): Promise<SearchSuggestion[]> {
  await delay(140)
  const q = normalize(query)
  if (!q) return []
  return [...mockState.values()]
    .filter((g) => !platform || g.platform === platform)
    .filter(
      (g) =>
        textOf(g).includes(q) ||
        (g.externalId > 0 && String(g.externalId).startsWith(q)) ||
        (g.placeId !== undefined && String(g.placeId).startsWith(q)),
    )
    .sort((a, b) => b.playing - a.playing)
    .slice(0, 8)
    .map(toSuggestion)
}

/** Takip önerileri ve katalog tarayıcısı için tüm oyunlar (seçki kimlikleri hariç) */
export function catalog(platform?: PlatformId) {
  return [...mockState.values()]
    .filter((g) => (!platform || g.platform === platform) && !g.id.startsWith('roblox:p'))
    .sort((a, b) => b.playing - a.playing)
}

/** Katalog tarayıcısı için hafif arama: önceden normalleştirilmiş metinde arar */
export function matchesQuery(g: Game, query: string) {
  const q = normalize(query)
  if (!q) return true
  return textOf(g).includes(q) || String(g.externalId).startsWith(q) || (g.placeId !== undefined && String(g.placeId).startsWith(q))
}

/* ====================================================================== */
/*  KAYIT VE ÜST DÜZEY FONKSİYONLAR                                       */
/* ====================================================================== */

export const providers: Record<PlatformId, GameProvider> = {
  roblox: robloxProvider,
  steam: steamProvider,
}

export interface LoadResult<T> {
  data: T
  /** Verinin en az bir kısmı canlı API'den geldi mi */
  live: boolean
  /** Canlı istek denendi ama başarısız olduysa nedeni */
  error?: string
}

function readCache(): Record<string, Game> {
  return readStore<Record<string, Game>>(KEYS.cache, {})
}
function writeCache(games: Game[]) {
  const cache = readCache()
  for (const g of games) cache[g.id] = g
  writeStore(KEYS.cache, cache)
}

/** Kimlik listesini yükler. Canlı başarısız olan platformlar örnek veriye ya da son bilinen kopyaya düşer. */
export async function loadGames(ids: string[], mode: DataMode): Promise<LoadResult<Game[]>> {
  const live = await wantsLive(mode)
  const byPlatform: Record<PlatformId, string[]> = { roblox: [], steam: [] }
  for (const id of ids) {
    const { platform } = parseId(id)
    if (platform === 'roblox' || platform === 'steam') byPlatform[platform].push(id)
  }

  const results: Game[] = []
  const errors: string[] = []
  let anyLive = false

  if (live) {
    await Promise.all(
      (Object.keys(byPlatform) as PlatformId[]).map(async (p) => {
        const list = byPlatform[p]
        if (!list.length) return
        try {
          const games = await providers[p].getGames(list)
          games.forEach(recordSnapshot)
          writeCache(games)
          results.push(...games)
          anyLive = true
          // Canlıda dönmeyen kimlikler için örnek veri
          const got = new Set(games.map((g) => g.id))
          results.push(...fromMockOrCache(list.filter((id) => !got.has(id))))
        } catch (e) {
          errors.push(`${providers[p].label}: ${(e as Error).message}`)
          results.push(...fromMockOrCache(list))
        }
      }),
    )
  } else {
    await delay(420)
    results.push(...fromMockOrCache(ids))
  }

  const map = new Map(results.map((g) => [g.id, g]))
  return {
    data: ids.map((id) => map.get(id)).filter((g): g is Game => Boolean(g)),
    live: anyLive,
    error: mode === 'canli' && errors.length ? errors.join(' · ') : undefined,
  }
}

function fromMockOrCache(ids: string[]): Game[] {
  const mock = mockGetGames(ids)
  const have = new Set(mock.map((g) => g.id))
  const cache = readCache()
  return [...mock, ...ids.filter((id) => !have.has(id) && cache[id]).map((id) => cache[id])]
}

export async function searchGames(query: string, mode: DataMode, platform?: PlatformId): Promise<LoadResult<SearchSuggestion[]>> {
  if (!(await wantsLive(mode))) return { data: await mockSearch(query, platform), live: false }
  const targets = platform ? [platform] : (['roblox', 'steam'] as PlatformId[])
  const settled = await Promise.allSettled(targets.map((p) => providers[p].search(query)))
  const data: SearchSuggestion[] = []
  const failed: PlatformId[] = []
  settled.forEach((r, i) => (r.status === 'fulfilled' ? data.push(...r.value) : failed.push(targets[i])))
  // Başarısız platformlar için örnek veriden sonuç
  for (const p of failed) data.push(...(await mockSearch(query, p)))
  return {
    data: data.sort((a, b) => (b.playing ?? 0) - (a.playing ?? 0)).slice(0, 10),
    live: failed.length < targets.length,
    error: failed.length ? 'Bazı platformlarda canlı arama yapılamadı' : undefined,
  }
}

/** Hidden Gems: el seçkisi + katalogdan türetilenler; canlı modda seçki Roblox'tan güncellenir */
export async function loadGems(mode: DataMode): Promise<LoadResult<Game[]>> {
  const curated = hiddenGems.map((g) => mockState.get(`roblox:p${g.placeId}`) ?? gemToGame(g))
  const derived = derivedGemIds.map((id) => mockState.get(id)).filter((g): g is Game => Boolean(g))
  const base = [...curated, ...derived]
  if (!(await wantsLive(mode))) {
    await delay(500)
    return { data: base.map((g) => ({ ...g })), live: false }
  }
  try {
    const live = await robloxProvider.getGames(curated.map((g) => g.id))
    const map = new Map(live.map((g) => [g.id, g]))
    // Seçkiye ait açıklama ve kapak korunur, sayılar canlıdan gelir
    return {
      data: base.map((g) => {
        const l = map.get(g.id)
        return l ? { ...l, description: g.description, genre: g.genre, cover: g.cover } : { ...g }
      }),
      live: map.size > 0,
    }
  } catch (e) {
    return { data: base.map((g) => ({ ...g })), live: false, error: (e as Error).message }
  }
}

/** Stüdyo oyunları: Universe ya da Place ID girilmişse canlı sayılarla güncellenir */
export async function loadStudio(list: StudioGame[], mode: DataMode): Promise<LoadResult<Game[]>> {
  const base = list.map(studioToGame)
  const linked = list.filter((s) => s.universeId || s.placeId)
  if (!linked.length || !(await wantsLive(mode))) return { data: base, live: false }
  try {
    const ids = linked.map((s) => (s.universeId ? `roblox:${s.universeId}` : `roblox:p${s.placeId}`))
    const live = await robloxProvider.getGames(ids)
    const map = new Map(live.map((g) => [g.id, g]))
    return {
      data: base.map((g, i) => {
        const s = list[i]
        const key = s.universeId ? `roblox:${s.universeId}` : s.placeId ? `roblox:p${s.placeId}` : ''
        const l = map.get(key)
        return l
          ? { ...g, playing: l.playing, reach: l.reach, upVotes: l.upVotes, downVotes: l.downVotes, favorites: l.favorites, maxPlayers: l.maxPlayers, updated: l.updated, iconUrl: g.iconUrl ?? l.iconUrl, externalId: l.externalId, source: 'studio' as const }
          : g
      }),
      live: map.size > 0,
    }
  } catch (e) {
    return { data: base, live: false, error: (e as Error).message }
  }
}

/* ====================================================================== */
/*  GEÇMİŞ VE HESAPLAMALAR                                                */
/* ====================================================================== */

/**
 * Roblox ve Steam'in herkese açık API'leri geçmiş oyuncu verisi sunmaz. Canlı modda her başarılı
 * çekim bir ölçüm olarak saklanır ve grafikte modelin üzerine yazılır.
 */
function recordSnapshot(g: Game) {
  const key = KEYS.snapshot + g.id
  const list = readStore<HistoryPoint[]>(key, [])
  list.push({ t: Date.now(), playing: g.playing })
  const cutoff = Date.now() - 30 * 86_400_000
  writeStore(key, list.filter((p) => p.t >= cutoff).slice(-2000))
}

export function getHistory(game: Game): { points: HistoryPoint[]; recorded: number } {
  const synthetic = generateHistory(game)
  const recorded = readStore<HistoryPoint[]>(KEYS.snapshot + game.id, [])
  if (recorded.length < 2) return { points: synthetic, recorded: recorded.length }
  const byHour = new Map<number, number>()
  for (const p of recorded) byHour.set(Math.floor(p.t / 3_600_000), p.playing)
  return {
    points: synthetic.map((p) => {
      const real = byHour.get(Math.floor(p.t / 3_600_000))
      return real === undefined ? p : { t: p.t, playing: real }
    }),
    recorded: recorded.length,
  }
}

export function change24h(points: HistoryPoint[]) {
  if (points.length < 25) return 0
  const now = points[points.length - 1].playing
  const prev = points[points.length - 25].playing
  return prev ? ((now - prev) / prev) * 100 : 0
}

export function peak24h(points: HistoryPoint[]) {
  return Math.max(...points.slice(-25).map((p) => p.playing))
}

export function likeRatio(g: Pick<Game, 'upVotes' | 'downVotes'>) {
  const total = g.upVotes + g.downVotes
  return total ? (g.upVotes / total) * 100 : 0
}

/** Tahmini aktif sunucu: oyuncuların sunucu kapasitesinin ~%85 doluluğuyla dağıldığı varsayımı */
export function estimateServers(g: Pick<Game, 'playing' | 'maxPlayers'>) {
  if (!g.maxPlayers) return 0
  return Math.ceil(g.playing / (g.maxPlayers * 0.85))
}
