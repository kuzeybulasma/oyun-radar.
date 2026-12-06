import type { Game, PlatformId } from '../types/game'

/** Platform kimlikleri: renkler, etiketler ve metrik adları tek yerde */
export const PLATFORM = {
  roblox: {
    label: 'Roblox',
    primary: '#F43F5E',
    secondary: '#8B5CF6',
    glow: 'rgba(244,63,94,0.5)',
    chip: 'border-rose-400/30 bg-rose-500/10 text-rose-200',
    text: 'text-rose-300',
    gradient: 'from-rose-500 to-violet-600',
    reachLabel: 'Toplam ziyaret',
    ratingLabel: 'Beğeni oranı',
    idLabel: 'Universe ID',
  },
  steam: {
    label: 'Steam',
    primary: '#38BDF8',
    secondary: '#1D4ED8',
    glow: 'rgba(56,189,248,0.5)',
    chip: 'border-sky-400/30 bg-sky-500/10 text-sky-200',
    text: 'text-sky-300',
    gradient: 'from-sky-400 to-blue-700',
    reachLabel: 'Toplam inceleme',
    ratingLabel: 'Olumlu inceleme',
    idLabel: 'App ID',
  },
} satisfies Record<PlatformId, Record<string, string>>

export const STUDIO = {
  primary: '#F59E0B',
  glow: 'rgba(245,158,11,0.55)',
}

export function platformOf(g: Pick<Game, 'platform'>) {
  return PLATFORM[g.platform]
}

/** Steam'in inceleme özeti etiketleri (yüzdeye göre) */
export function steamRatingText(ratio: number, total: number) {
  if (total < 10) return 'Yetersiz inceleme'
  if (ratio >= 95 && total >= 500) return 'Son Derece Olumlu'
  if (ratio >= 80) return total >= 50 ? 'Çok Olumlu' : 'Olumlu'
  if (ratio >= 70) return 'Çoğunlukla Olumlu'
  if (ratio >= 40) return 'Karışık'
  if (ratio >= 20) return 'Çoğunlukla Olumsuz'
  return 'Olumsuz'
}

/** Detay paneli için adres çubuğu biçimi: roblox:123 → oyun-roblox-123 */
export function idToHash(id: string) {
  return `oyun-${id.replace(':', '-')}`
}

export function hashToId(hash: string): string | null {
  const m = /^#oyun-(roblox|steam|studio)-([A-Za-z0-9-]+)$/.exec(hash)
  return m ? `${m[1]}:${m[2]}` : null
}
