import type { StudioGame } from '../types/game'

/** "Benim Stüdyom" vitrini ilk açılışta boş kalmasın diye gelen iki örnek geliştirici projesi */
export const studioSamples: StudioGame[] = [
  {
    id: 'ornek-neon-parkur',
    name: 'Neon Parkur: Gece Koşusu',
    genre: 'Parkur',
    playing: 184,
    visits: 48_300,
    likeRatio: 93.4,
    maxPlayers: 12,
    updated: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    status: 'beta',
    description: 'Neon ışıklı çatılarda zamana karşı koşu. Haftalık sıralama tablosu ve gizli kısa yollar.',
  },
  {
    id: 'ornek-ada-kasifleri',
    name: 'Ada Kaşifleri',
    genre: 'Macera',
    playing: 37,
    visits: 9_870,
    likeRatio: 88.1,
    maxPlayers: 8,
    updated: new Date(Date.now() - 11 * 86_400_000).toISOString(),
    status: 'yayinda',
    description: 'Arkadaşlarınla sal yap, kayıp adaları keşfet, hazine haritalarının parçalarını birleştir.',
  },
]
