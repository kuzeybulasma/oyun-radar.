import type { Game, HistoryPoint, PlatformId } from '../types/game'

/** Metinden tekrar üretilebilir 32 bit tohum */
export function hashSeed(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** mulberry32 sözde rastgele sayı üreteci */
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

/** Platformun küresel kitlesine göre günlük zirve saati (UTC) */
const PEAK_UTC: Record<PlatformId, number> = { roblox: 17, steam: 14 }

function dailyCycle(date: Date, platform: PlatformId) {
  const h = date.getUTCHours() + date.getUTCMinutes() / 60
  const wave = Math.cos(((h - PEAK_UTC[platform]) / 24) * Math.PI * 2)
  const day = date.getUTCDay()
  const weekend = day === 0 || day === 6 ? (platform === 'roblox' ? 0.12 : 0.07) : 0
  const amplitude = platform === 'roblox' ? 0.32 : 0.22
  return 1 + wave * amplitude + weekend
}

/**
 * 30 günlük saatlik sentetik geçmiş. Son nokta oyunun mevcut oyuncu sayısına eşitlenir,
 * böylece grafik ile KPI'lar her zaman tutarlıdır.
 */
export function generateHistory(game: Pick<Game, 'id' | 'platform' | 'playing' | 'trendHint'>, now = Date.now()): HistoryPoint[] {
  const hours = 30 * 24
  const trend = game.trendHint ?? 0
  const rand = rng(hashSeed(game.id))
  const nowHour = Math.floor(now / 3_600_000) * 3_600_000
  const raw: number[] = []
  let noise = 0
  for (let i = hours; i >= 0; i--) {
    const t = nowHour - i * 3_600_000
    const progress = 1 - i / hours
    const base = 1 - trend + trend * progress
    noise = noise * 0.85 + (rand() - 0.5) * 0.06
    // Ara sıra güncelleme günü sıçraması; son 24 saate denk gelmez ki anlık değer yapay görünmesin
    const roll = rand()
    const spike = i > 24 && roll > 0.995 ? 0.35 : 0
    raw.push(Math.max(0.05, base * dailyCycle(new Date(t), game.platform) * (1 + noise + spike)))
  }
  const last = raw[raw.length - 1]
  const scale = game.playing / last
  return raw.map((v, idx) => ({ t: nowHour - (hours - idx) * 3_600_000, playing: Math.round(v * scale) }))
}
