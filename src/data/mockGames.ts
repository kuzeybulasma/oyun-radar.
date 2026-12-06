import type { CoverTheme, Game, Genre, HistoryPoint } from '../types/game'

/**
 * Popüler Roblox oyunları için örnek veri seti.
 * Sayılar gerçekçi büyüklüklerde seçilmiş örnek değerlerdir; canlı veri değildir.
 * Canlı mod açıldığında aynı universeId'ler Roblox API'sinden yeniden çekilir.
 */
interface Seed {
  universeId: number
  rootPlaceId: number
  name: string
  creator: string
  genre: Genre
  cover: CoverTheme
  description: string
  playing: number
  visits: number
  favorites: number
  likeRatio: number
  votes: number
  maxPlayers: number
  created: string
  updated: string
  /** Son 30 gündeki genel eğilim (-0.4 … +0.6) */
  trend: number
}

const seeds: Seed[] = [
  {
    universeId: 7436755782,
    rootPlaceId: 126884695634066,
    name: 'Grow a Garden',
    creator: 'The Garden Game',
    genre: 'Simülasyon',
    cover: 'garden',
    description: 'Tohum ek, bahçeni büyüt, nadir mutasyonlu meyveleri sat ve komşularınla takas yap.',
    playing: 1_284_500,
    visits: 31_420_000_000,
    favorites: 14_820_000,
    likeRatio: 0.91,
    votes: 4_210_000,
    maxPlayers: 6,
    created: '2025-03-26T00:00:00Z',
    updated: '2026-12-05T17:00:00Z',
    trend: 0.12,
  },
  {
    universeId: 994732206,
    rootPlaceId: 2753915549,
    name: 'Blox Fruits',
    creator: 'Gamer Robot Inc',
    genre: 'Macera',
    cover: 'pirate',
    description: 'Denizlerde yelken aç, şeytan meyveleri topla ve kılıç ustası ya da korsan kaptanı ol.',
    playing: 512_300,
    visits: 52_870_000_000,
    favorites: 21_640_000,
    likeRatio: 0.93,
    votes: 9_870_000,
    maxPlayers: 12,
    created: '2019-01-16T00:00:00Z',
    updated: '2026-12-04T15:00:00Z',
    trend: 0.04,
  },
  {
    universeId: 1686885941,
    rootPlaceId: 4924922222,
    name: 'Brookhaven 🏡RP',
    creator: 'Wolfpaq Games',
    genre: 'Rol Yapma',
    cover: 'town',
    description: 'Ev satın al, araba sür, arkadaşlarınla kasabada istediğin hayatı canlandır.',
    playing: 638_900,
    visits: 74_300_000_000,
    favorites: 31_020_000,
    likeRatio: 0.89,
    votes: 7_650_000,
    maxPlayers: 30,
    created: '2020-04-21T00:00:00Z',
    updated: '2026-12-01T12:00:00Z',
    trend: -0.03,
  },
  {
    universeId: 383310974,
    rootPlaceId: 920587237,
    name: 'Adopt Me!',
    creator: 'Uplift Games',
    genre: 'Evcil Hayvan',
    cover: 'pets',
    description: 'Evcil hayvan sahiplen, yumurtadan çıkar, büyüt ve evini dilediğin gibi dekore et.',
    playing: 214_700,
    visits: 40_150_000_000,
    favorites: 28_710_000,
    likeRatio: 0.87,
    votes: 6_020_000,
    maxPlayers: 48,
    created: '2017-07-14T00:00:00Z',
    updated: '2026-11-28T18:00:00Z',
    trend: -0.08,
  },
  {
    universeId: 5203828273,
    rootPlaceId: 15101393044,
    name: 'Dress To Impress',
    creator: 'Dress To Impress',
    genre: 'Moda',
    cover: 'fashion',
    description: 'Temaya uygun kombinini hazırla, podyuma çık ve diğer oyuncuların oylarıyla kazan.',
    playing: 178_400,
    visits: 6_840_000_000,
    favorites: 9_310_000,
    likeRatio: 0.9,
    votes: 2_480_000,
    maxPlayers: 16,
    created: '2023-10-30T00:00:00Z',
    updated: '2026-12-03T20:00:00Z',
    trend: 0.21,
  },
  {
    universeId: 3317771874,
    rootPlaceId: 8737899170,
    name: 'Pet Simulator 99',
    creator: 'BIG Games Pets',
    genre: 'Evcil Hayvan',
    cover: 'gems',
    description: 'Elmas topla, devasa evcil hayvanlar çıkar ve yeni dünyaların kilidini aç.',
    playing: 96_200,
    visits: 5_120_000_000,
    favorites: 3_870_000,
    likeRatio: 0.85,
    votes: 1_340_000,
    maxPlayers: 12,
    created: '2023-12-09T00:00:00Z',
    updated: '2026-12-02T16:00:00Z',
    trend: -0.15,
  },
  {
    universeId: 66654135,
    rootPlaceId: 142823291,
    name: 'Murder Mystery 2',
    creator: 'Nikilis',
    genre: 'Gizem',
    cover: 'mystery',
    description: 'Masum, şerif ya da şüpheli: herkesin bir rolü var, gerçeği zaman dolmadan bul.',
    playing: 121_800,
    visits: 15_960_000_000,
    favorites: 12_430_000,
    likeRatio: 0.88,
    votes: 3_910_000,
    maxPlayers: 12,
    created: '2014-01-17T00:00:00Z',
    updated: '2026-11-30T14:00:00Z',
    trend: 0.02,
  },
  {
    universeId: 703124385,
    rootPlaceId: 1962086868,
    name: 'Tower of Hell',
    creator: 'YXCeptional Studios',
    genre: 'Parkur',
    cover: 'tower',
    description: 'Kontrol noktası yok, rastgele katlar var. Kule sıfırlanmadan zirveye ulaş.',
    playing: 34_600,
    visits: 27_480_000_000,
    favorites: 8_150_000,
    likeRatio: 0.84,
    votes: 2_760_000,
    maxPlayers: 20,
    created: '2018-06-12T00:00:00Z',
    updated: '2026-11-22T10:00:00Z',
    trend: -0.05,
  },
  {
    universeId: 2440500124,
    rootPlaceId: 6516141723,
    name: 'DOORS',
    creator: 'LSPLASH',
    genre: 'Korku',
    cover: 'doors',
    description: 'Gizemli otelde kapıları tek tek aç, karanlıktaki varlıklardan saklanarak hayatta kal.',
    playing: 58_900,
    visits: 6_210_000_000,
    favorites: 7_920_000,
    likeRatio: 0.95,
    votes: 3_150_000,
    maxPlayers: 4,
    created: '2021-03-14T00:00:00Z',
    updated: '2026-11-26T19:00:00Z',
    trend: 0.09,
  },
  {
    universeId: 7326934954,
    rootPlaceId: 79546208627805,
    name: '99 Nights in the Forest',
    creator: "Grandma's Favourite Games",
    genre: 'Hayatta Kalma',
    cover: 'forest',
    description: 'Ormanda 99 gece hayatta kal: kamp ateşini söndürme, kayıp çocukları bul.',
    playing: 402_600,
    visits: 9_780_000_000,
    favorites: 6_540_000,
    likeRatio: 0.92,
    votes: 2_870_000,
    maxPlayers: 5,
    created: '2025-04-18T00:00:00Z',
    updated: '2026-12-05T21:00:00Z',
    trend: 0.34,
  },
  {
    universeId: 245662005,
    rootPlaceId: 606849621,
    name: 'Jailbreak',
    creator: 'Badimo',
    genre: 'Aksiyon',
    cover: 'heist',
    description: 'Polis ya da kaçak ol: soygunlar planla, kovalamacalarda ustalığını göster.',
    playing: 27_300,
    visits: 7_640_000_000,
    favorites: 7_380_000,
    likeRatio: 0.86,
    votes: 2_240_000,
    maxPlayers: 30,
    created: '2017-04-21T00:00:00Z',
    updated: '2026-11-18T17:00:00Z',
    trend: -0.11,
  },
  {
    universeId: 111958650,
    rootPlaceId: 286090429,
    name: 'Arsenal',
    creator: 'ROLVe Community',
    genre: 'Nişancı',
    cover: 'arena',
    description: 'Her vuruşta silahın değişir; turu altın bıçakla ilk bitiren kazanır.',
    playing: 19_700,
    visits: 5_430_000_000,
    favorites: 5_120_000,
    likeRatio: 0.87,
    votes: 2_060_000,
    maxPlayers: 16,
    created: '2015-08-02T00:00:00Z',
    updated: '2026-11-12T13:00:00Z',
    trend: -0.02,
  },
]

export const mockGames: Game[] = seeds.map((s) => ({
  id: `roblox-${s.universeId}`,
  platform: 'roblox',
  universeId: s.universeId,
  rootPlaceId: s.rootPlaceId,
  name: s.name,
  creator: s.creator,
  creatorVerified: true,
  genre: s.genre,
  description: s.description,
  playing: s.playing,
  visits: s.visits,
  favorites: s.favorites,
  upVotes: Math.round(s.votes * s.likeRatio),
  downVotes: Math.round(s.votes * (1 - s.likeRatio)),
  maxPlayers: s.maxPlayers,
  created: s.created,
  updated: s.updated,
  cover: s.cover,
  source: 'mock',
}))

const trendByUniverse = new Map(seeds.map((s) => [s.universeId, s.trend]))

export const DEFAULT_WATCHLIST = [7436755782, 994732206, 1686885941, 7326934954, 5203828273, 2440500124]

/** Tekrar üretilebilir sözde rastgele sayı üreteci (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Türkiye saatine göre günlük oyuncu döngüsü: sabah dip, akşam 20:00 civarı zirve. */
function dailyCycle(date: Date) {
  const h = (date.getUTCHours() + 3 + date.getUTCMinutes() / 60) % 24
  const wave = Math.cos(((h - 20) / 24) * Math.PI * 2)
  const day = date.getUTCDay()
  const weekend = day === 0 || day === 6 ? 0.12 : 0
  return 1 + wave * 0.32 + weekend
}

/**
 * Bir oyun için 30 günlük, saatlik çözünürlüklü sentetik geçmiş üretir.
 * Son nokta oyunun mevcut oyuncu sayısına eşitlenir; böylece grafik ve KPI'lar tutarlı kalır.
 */
export function generateHistory(game: Game, now = Date.now()): HistoryPoint[] {
  const hours = 30 * 24
  const trend = trendByUniverse.get(game.universeId) ?? 0
  const rand = rng(game.universeId % 2147483647)
  const raw: number[] = []
  let noise = 0
  const nowHour = Math.floor(now / 3_600_000) * 3_600_000
  for (let i = hours; i >= 0; i--) {
    const t = nowHour - i * 3_600_000
    const progress = 1 - i / hours
    const base = 1 - trend + trend * progress * 1.0
    noise = noise * 0.85 + (rand() - 0.5) * 0.06
    // Ara sıra güncelleme günü sıçraması
    const spike = rand() > 0.995 ? 0.35 : 0
    raw.push(Math.max(0.05, base * dailyCycle(new Date(t)) * (1 + noise + spike)))
  }
  const scale = game.playing / raw[raw.length - 1]
  return raw.map((v, idx) => ({
    t: nowHour - (hours - idx) * 3_600_000,
    playing: Math.round(v * scale),
  }))
}
