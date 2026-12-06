import { generateHistory, mockGames } from '../data/mockGames'
import type {
  CoverTheme,
  Game,
  GameProvider,
  Genre,
  HistoryPoint,
  PlatformId,
  SearchSuggestion,
} from '../types/game'

/**
 * Servis katmanı
 * ---------------
 * Tarayıcı Roblox API'lerine doğrudan istek atamaz (CORS). Bu yüzden tüm istekler
 * aynı origin üzerindeki bir proxy'ye gider:
 *
 *   /api/roblox/games/...       -> https://games.roblox.com/...
 *   /api/roblox/thumbnails/...  -> https://thumbnails.roblox.com/...
 *   /api/roblox/apis/...        -> https://apis.roblox.com/...
 *
 * Geliştirmede bu yönlendirmeyi vite.config.ts yapar; üretimde server/proxy.mjs
 * (ya da aynı yolları karşılayan herhangi bir API Route) kullanılır.
 * Farklı bir proxy adresi için VITE_ROBLOX_PROXY ortam değişkenini verin.
 */
const PROXY_BASE: string = (import.meta.env.VITE_ROBLOX_PROXY as string | undefined) ?? '/api/roblox'
const TIMEOUT_MS = 8000

export type DataMode = 'ornek' | 'canli'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function getJson<T>(path: string): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${PROXY_BASE}${path}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    if (!res.ok) throw new ApiError(`İstek başarısız (${res.status})`, res.status)
    const type = res.headers.get('content-type') ?? ''
    if (!type.includes('json')) throw new ApiError('Proxy JSON döndürmedi', 502)
    return (await res.json()) as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError('Roblox API’sine ulaşılamadı', 0)
  } finally {
    clearTimeout(timer)
  }
}

/* ---------- Roblox yanıt tipleri ---------- */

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
  state: string
  imageUrl: string | null
}
interface RbxOmniContent {
  contentType?: string
  universeId?: number
  rootPlaceId?: number
  name?: string
  creatorName?: string
  playerCount?: number
}
interface RbxOmniGroup {
  contentGroupType?: string
  contents?: RbxOmniContent[]
}

/* ---------- Tür eşleme ---------- */

const genreTable: [RegExp, Genre, CoverTheme][] = [
  [/horror|korku/i, 'Korku', 'doors'],
  [/surviv/i, 'Hayatta Kalma', 'forest'],
  [/shoot|fps|nişan/i, 'Nişancı', 'arena'],
  [/obby|platform|parkour/i, 'Parkur', 'tower'],
  [/roleplay|avatar|town|city|life/i, 'Rol Yapma', 'town'],
  [/fashion|dress/i, 'Moda', 'fashion'],
  [/pet/i, 'Evcil Hayvan', 'pets'],
  [/simulat|tycoon|farm|garden/i, 'Simülasyon', 'garden'],
  [/adventure|rpg|fighting|battle/i, 'Macera', 'pirate'],
  [/action|sport|racing/i, 'Aksiyon', 'heist'],
  [/mystery|puzzle|party/i, 'Gizem', 'mystery'],
]

export function mapGenre(...labels: (string | undefined)[]): { genre: Genre; cover: CoverTheme } {
  const text = labels.filter(Boolean).join(' ')
  for (const [re, genre, cover] of genreTable) if (re.test(text)) return { genre, cover }
  return { genre: 'Diğer', cover: 'generic' }
}

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/* ---------- Roblox sağlayıcısı (canlı) ---------- */

export const robloxProvider: GameProvider = {
  platform: 'roblox',
  label: 'Roblox',

  async getGames(universeIds) {
    const ids = [...new Set(universeIds)].filter((n) => Number.isFinite(n) && n > 0)
    if (!ids.length) return []
    const result: Game[] = []
    for (const part of chunk(ids, 50)) {
      const q = part.join(',')
      const [games, votes, thumbs] = await Promise.all([
        getJson<{ data: RbxGame[] }>(`/games/v1/games?universeIds=${q}`),
        getJson<{ data: RbxVotes[] }>(`/games/v1/games/votes?universeIds=${q}`).catch(() => ({ data: [] as RbxVotes[] })),
        getJson<{ data: RbxThumb[] }>(
          `/thumbnails/v1/games/icons?universeIds=${q}&returnPolicy=PlaceHolder&size=256x256&format=Png&isCircular=false`,
        ).catch(() => ({ data: [] as RbxThumb[] })),
      ])
      const voteMap = new Map(votes.data.map((v) => [v.id, v]))
      const thumbMap = new Map(thumbs.data.map((t) => [t.targetId, t.imageUrl ?? undefined]))
      for (const g of games.data) {
        const v = voteMap.get(g.id)
        const { genre, cover } = mapGenre(g.genre_l1, g.genre, g.name)
        result.push({
          id: `roblox-${g.id}`,
          platform: 'roblox',
          universeId: g.id,
          rootPlaceId: g.rootPlaceId,
          name: g.name,
          creator: g.creator?.name ?? 'Bilinmiyor',
          creatorVerified: Boolean(g.creator?.hasVerifiedBadge),
          genre,
          description: g.description ?? '',
          playing: g.playing ?? 0,
          visits: g.visits,
          favorites: g.favoritedCount,
          upVotes: v?.upVotes ?? 0,
          downVotes: v?.downVotes ?? 0,
          maxPlayers: g.maxPlayers,
          created: g.created,
          updated: g.updated,
          iconUrl: thumbMap.get(g.id),
          cover,
          source: 'live',
        })
      }
    }
    return result
  },

  async search(query) {
    const trimmed = query.trim()
    if (!trimmed) return []
    const asNumber = Number(trimmed)
    if (Number.isInteger(asNumber) && asNumber > 0) {
      // Önce Place ID olarak dene, olmazsa Universe ID kabul et
      const fromPlace = await this.resolvePlaceId(asNumber).catch(() => null)
      const games = await this.getGames([fromPlace ?? asNumber])
      return games.map(toSuggestion)
    }
    const session = crypto.randomUUID()
    const res = await getJson<{ searchResults?: RbxOmniGroup[] }>(
      `/apis/search-api/omni-search?searchQuery=${encodeURIComponent(trimmed)}&sessionId=${session}&pageType=all`,
    )
    const contents = (res.searchResults ?? [])
      .filter((g) => (g.contentGroupType ?? '').toLowerCase() === 'game')
      .flatMap((g) => g.contents ?? [])
      .filter((c): c is Required<Pick<RbxOmniContent, 'universeId'>> & RbxOmniContent => typeof c.universeId === 'number')
      .slice(0, 8)
    const thumbs = await getJson<{ data: RbxThumb[] }>(
      `/thumbnails/v1/games/icons?universeIds=${contents.map((c) => c.universeId).join(',')}&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false`,
    ).catch(() => ({ data: [] as RbxThumb[] }))
    const thumbMap = new Map(thumbs.data.map((t) => [t.targetId, t.imageUrl ?? undefined]))
    return contents.map((c) => ({
      universeId: c.universeId,
      rootPlaceId: c.rootPlaceId ?? 0,
      name: c.name ?? 'Adsız oyun',
      creator: c.creatorName ?? 'Bilinmiyor',
      playing: c.playerCount ?? 0,
      iconUrl: thumbMap.get(c.universeId),
      cover: mapGenre(c.name).cover,
      source: 'live' as const,
    }))
  },

  async resolvePlaceId(placeId) {
    const res = await getJson<{ universeId: number | null }>(`/apis/universes/v1/places/${placeId}/universe`)
    return res.universeId ?? null
  },
}

/* ---------- Örnek veri sağlayıcısı ---------- */

function normalize(s: string) {
  return s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
}

function toSuggestion(g: Game): SearchSuggestion {
  return {
    universeId: g.universeId,
    rootPlaceId: g.rootPlaceId,
    name: g.name,
    creator: g.creator,
    playing: g.playing,
    iconUrl: g.iconUrl,
    cover: g.cover,
    source: g.source,
  }
}

/** Örnek modda oyuncu sayıları birkaç saniyede bir hafifçe dalgalanır; canlı akış hissi verir. */
const mockState = new Map(mockGames.map((g) => [g.universeId, { ...g }]))

export function tickMockPlayers() {
  for (const g of mockState.values()) {
    const drift = 1 + (Math.random() - 0.48) * 0.012
    g.playing = Math.max(0, Math.round(g.playing * drift))
    g.visits += Math.round(g.playing * 0.0009)
  }
}

export const mockProvider: GameProvider = {
  platform: 'roblox',
  label: 'Roblox (örnek veri)',
  async getGames(universeIds) {
    await delay(450)
    return universeIds.map((id) => mockState.get(id)).filter((g): g is Game => Boolean(g)).map((g) => ({ ...g }))
  },
  async search(query) {
    await delay(160)
    const q = normalize(query)
    if (!q) return []
    return [...mockState.values()]
      .filter(
        (g) =>
          normalize(g.name).includes(q) ||
          normalize(g.creator).includes(q) ||
          String(g.universeId).startsWith(q) ||
          String(g.rootPlaceId).startsWith(q),
      )
      .sort((a, b) => b.playing - a.playing)
      .slice(0, 8)
      .map(toSuggestion)
  },
  async resolvePlaceId(placeId) {
    return [...mockState.values()].find((g) => g.rootPlaceId === placeId)?.universeId ?? null
  },
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/* ---------- Sağlayıcı kaydı (Steam / Fortnite için genişletilebilir) ---------- */

export const providers: Record<PlatformId, { live?: GameProvider; mock?: GameProvider; label: string; ready: boolean }> = {
  roblox: { live: robloxProvider, mock: mockProvider, label: 'Roblox', ready: true },
  steam: { label: 'Steam', ready: false },
  fortnite: { label: 'Fortnite', ready: false },
}

/* ---------- Uygulamanın kullandığı üst düzey fonksiyonlar ---------- */

export interface LoadResult<T> {
  data: T
  /** Gerçekte kullanılan kaynak. Canlı istek başarısız olursa 'ornek'e düşer. */
  usedMode: DataMode
  error?: string
}

/** Canlı modda bulunamayan, sonradan eklenmiş oyunlar için son bilinen kopyaları saklar. */
const CACHE_KEY = 'oyunradar:oyun-onbellek'

function readCache(): Record<string, Game> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Game>
  } catch {
    return {}
  }
}
function writeCache(games: Game[]) {
  try {
    const cache = readCache()
    for (const g of games) cache[g.universeId] = g
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    /* depolama kapalıysa önbellek olmadan devam edilir */
  }
}

export async function loadGames(universeIds: number[], mode: DataMode): Promise<LoadResult<Game[]>> {
  const order = (games: Game[]) =>
    universeIds.map((id) => games.find((g) => g.universeId === id)).filter((g): g is Game => Boolean(g))

  if (mode === 'canli') {
    try {
      const live = await robloxProvider.getGames(universeIds)
      writeCache(live)
      live.forEach(recordSnapshot)
      return { data: order(live), usedMode: 'canli' }
    } catch (e) {
      const fallback = await fromMockOrCache(universeIds)
      return { data: order(fallback), usedMode: 'ornek', error: (e as Error).message }
    }
  }
  return { data: order(await fromMockOrCache(universeIds)), usedMode: 'ornek' }
}

async function fromMockOrCache(ids: number[]) {
  const mock = await mockProvider.getGames(ids)
  const have = new Set(mock.map((g) => g.universeId))
  const cache = readCache()
  const cached = ids.filter((id) => !have.has(id) && cache[id]).map((id) => cache[id])
  return [...mock, ...cached]
}

export async function searchGames(query: string, mode: DataMode): Promise<LoadResult<SearchSuggestion[]>> {
  if (mode === 'canli') {
    try {
      return { data: await robloxProvider.search(query), usedMode: 'canli' }
    } catch (e) {
      return { data: await mockProvider.search(query), usedMode: 'ornek', error: (e as Error).message }
    }
  }
  return { data: await mockProvider.search(query), usedMode: 'ornek' }
}

/* ---------- Geçmiş veri ---------- */

/**
 * Roblox herkese açık API'si geçmiş oyuncu sayısı sunmaz. Canlı modda her başarılı
 * çekimde bir ölçüm saklanır; grafikte bu gerçek ölçümler sentetik eğrinin üzerine yazılır.
 */
const SNAP_PREFIX = 'oyunradar:olcum:'

function recordSnapshot(g: Game) {
  try {
    const key = SNAP_PREFIX + g.universeId
    const list = JSON.parse(localStorage.getItem(key) ?? '[]') as HistoryPoint[]
    list.push({ t: Date.now(), playing: g.playing })
    const cutoff = Date.now() - 30 * 86_400_000
    localStorage.setItem(key, JSON.stringify(list.filter((p) => p.t >= cutoff).slice(-2000)))
  } catch {
    /* depolama yoksa ölçüm saklanmaz */
  }
}

export function getRecordedSnapshots(universeId: number): HistoryPoint[] {
  try {
    return JSON.parse(localStorage.getItem(SNAP_PREFIX + universeId) ?? '[]') as HistoryPoint[]
  } catch {
    return []
  }
}

export function getHistory(game: Game): { points: HistoryPoint[]; recorded: number } {
  const synthetic = generateHistory(game)
  const recorded = getRecordedSnapshots(game.universeId)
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

/** Son 24 saatteki değişim yüzdesi */
export function change24h(points: HistoryPoint[]) {
  if (points.length < 25) return 0
  const now = points[points.length - 1].playing
  const prev = points[points.length - 25].playing
  return prev ? ((now - prev) / prev) * 100 : 0
}

export function peak24h(points: HistoryPoint[]) {
  return Math.max(...points.slice(-25).map((p) => p.playing))
}

export function likeRatio(g: Game) {
  const total = g.upVotes + g.downVotes
  return total ? (g.upVotes / total) * 100 : 0
}

/** Tahmini aktif sunucu: oyuncular, sunucu kapasitesinin ~%85 doluluğuyla dağılır varsayımı */
export function estimateServers(g: Game) {
  if (!g.maxPlayers) return 0
  return Math.ceil(g.playing / (g.maxPlayers * 0.85))
}

export function robloxGameUrl(g: Game) {
  return `https://www.roblox.com/games/${g.rootPlaceId}`
}
