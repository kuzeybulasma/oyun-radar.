# OyunRadar · Oyun Analiz & Takip Paneli

Roblox oyunlarının anlık oyuncu (CCU), toplam ziyaret, beğeni oranı, favori ve trend verilerini tek ekranda toplayan, karanlık temalı analiz paneli.

**Teknolojiler:** Vite · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Recharts · Lucide React

## Çalıştırma

```bash
npm install
npm run dev          # http://localhost:5173 (Roblox proxy'si dahil)
```

Üretim:

```bash
npm run build
npm start            # dist/ klasörünü sunar + /api/roblox proxy'si (PORT=8080)
```

## Veri modları

| Mod | Açıklama |
| --- | --- |
| **Örnek veri** | `src/data/mockGames.ts` içindeki 12 popüler oyun. Oyuncu sayıları 5 sn'de bir hafifçe dalgalanır. |
| **Canlı API** | Roblox'un herkese açık API'leri proxy üzerinden çekilir, 60 sn'de bir yenilenir. Ulaşılamazsa uyarı gösterilip örnek veriye düşülür. |

Seçim, izleme listesi ve canlı ölçümler `localStorage`'da saklanır.

## Proxy

Tarayıcı Roblox API'lerine CORS nedeniyle doğrudan erişemez. Tüm istekler şu yollara gider:

| Uygulama yolu | Hedef |
| --- | --- |
| `/api/roblox/games/*` | `https://games.roblox.com/*` |
| `/api/roblox/thumbnails/*` | `https://thumbnails.roblox.com/*` |
| `/api/roblox/apis/*` | `https://apis.roblox.com/*` |

- Geliştirme: `vite.config.ts` içindeki `server.proxy`
- Üretim: `server/proxy.mjs` (bağımlılıksız Node sunucusu, 30 sn önbellek)
- Başka bir proxy için: `VITE_ROBLOX_PROXY=https://proxy-adresin/api/roblox npm run build`

Kullanılan uç noktalar: `games/v1/games`, `games/v1/games/votes`, `thumbnails/v1/games/icons`,
`apis/universes/v1/places/{placeId}/universe`, `apis/search-api/omni-search`.

## Geçmiş veri hakkında

Roblox herkese açık geçmiş oyuncu verisi sunmaz. Grafikler mevcut oyuncu sayısına sabitlenmiş, günlük döngüyü modelleyen
bir eğri kullanır. Canlı modda her başarılı çekim gerçek ölçüm olarak kaydedilir ve grafikte modelin üzerine yazılır.

## Yeni platform eklemek (Steam, Fortnite…)

1. `src/types/game.ts` → `PlatformId`'ye platformu ekle.
2. `GameProvider` arayüzünü uygulayan bir sağlayıcı yaz (`getGames`, `search`, `resolvePlaceId`).
3. `src/services/gameApi.ts` → `providers` kaydında `ready: true` yap.

## Klasör yapısı

```
src/
  types/game.ts             Ortak tipler ve sağlayıcı sözleşmesi
  data/mockGames.ts         Örnek veri + sentetik geçmiş üretici
  services/gameApi.ts       Roblox & örnek sağlayıcılar, proxy istemcisi, hesaplamalar
  hooks/                    useDashboard (durum, yenileme), useGameSearch (debounce'lu arama)
  components/
    ui/                     SpotlightCard, AnimatedNumber, LiveDot, Skeleton, GameCover
    SearchBar, AddGameModal, OverviewBento, Watchlist, GameCard, GameDetail, TrendChart, Sparkline
server/proxy.mjs            Üretim sunucusu + API proxy
```
