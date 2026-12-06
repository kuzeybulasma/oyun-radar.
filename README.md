# OyunRadar · Oyun Analiz, Keşif ve Geliştirici Paneli

**Roblox** ve **Steam** oyunlarının anlık oyuncu, 24 saatlik zirve, beğeni / olumlu inceleme ve trend verilerini tek ekranda toplayan;
kendi Roblox Studio oyunlarını sergileyebileceğin ve gözden kaçmış Roblox cevherlerini keşfedebileceğin karanlık temalı panel.

**Teknolojiler:** Vite · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Recharts · Lucide React · localStorage

## Bölümler

| Sekme | İçerik |
| --- | --- |
| **Tümü** | Stüdyo vitrini, platform kıyaslı özet Bento, karma izleme listesi (kart ya da yan yana kıyas), Hidden Gems önizlemesi |
| **Roblox** / **Steam** | Platforma özel özet ve izleme listesi; arama da o platformla sınırlanır |
| **Benim Stüdyom** | Kendi oyunların: ekle, düzenle, sil (geri alınabilir), görsel yükle; stüdyonun 24 saatlik grafiği |
| **Hidden Gems** | %90+ beğenili, ana akışta kaybolmuş Roblox oyunları; etiket filtreleri, neden oynanmalı rozetleri, “Roblox’ta Oyna” |

Herhangi bir oyuna tıklayınca **detay analiz modalı** açılır (adres çubuğunda `#oyun-roblox-…`, `#oyun-steam-…` olarak paylaşılabilir):
KPI kartları, 24 Saat / 7 Gün / 30 Gün alan grafiği, beğeni / inceleme dağılımı ve oyun künyesi.

## Çalıştırma

```bash
npm install
npm run dev          # http://localhost:5173 (Roblox + Steam proxy'si ve /api/health dahil)
```

Üretim:

```bash
npm run build
npm start            # dist/ klasörünü sunar + /api proxy'si (PORT=8080)
```

## Veri modları

| Mod | Davranış |
| --- | --- |
| **Otomatik** (varsayılan) | Açılışta `/api/health` yoklanır. Proxy varsa canlı veri, yoksa uyarısız örnek veri. |
| **Örnek** | Her zaman yerleşik örnek veri. Oyuncu sayıları 5 sn'de bir hafifçe dalgalanır. |
| **Canlı** | Her zaman canlı API. Bir platform başarısız olursa sarı uyarı gösterilir, o platform örnek veriye düşer. |

GitHub Pages gibi yalnızca dosya sunan yerlerde proxy olmadığından uygulama otomatik olarak örnek veriyle çalışır.

## Proxy ve uç noktalar

Tarayıcı Roblox ve Steam API'lerine CORS nedeniyle doğrudan erişemez; tüm istekler aynı origin'deki proxy'den geçer.

| Uygulama yolu | Hedef | Kullanılan uç noktalar |
| --- | --- | --- |
| `/api/roblox/games/*` | games.roblox.com | `v1/games`, `v1/games/votes` |
| `/api/roblox/thumbnails/*` | thumbnails.roblox.com | `v1/games/icons` |
| `/api/roblox/apis/*` | apis.roblox.com | `universes/v1/places/{placeId}/universe`, `search-api/omni-search` |
| `/api/steam/api/*` | api.steampowered.com | `ISteamUserStats/GetNumberOfCurrentPlayers/v1` |
| `/api/steam/store/*` | store.steampowered.com | `api/appdetails`, `appreviews/{appid}`, `api/storesearch` |
| `/api/health` | — | Proxy'nin hazır olduğunu bildirir |

- Geliştirme: `vite.config.ts` · Üretim: `server/proxy.mjs` (bağımlılıksız, 30 sn önbellekli)
- Kullanılan Steam uç noktaları anahtar istemez. Yine de `STEAM_API_KEY` ortam değişkeni verilirse proxy
  api.steampowered.com isteklerine anahtarı **sunucu tarafında** ekler; anahtar tarayıcıya hiç gönderilmez.
- Başka bir proxy adresi için: `VITE_API_BASE=https://proxy-adresin/api npm run build`

## Benim Stüdyom

- Oyunlar `localStorage` içinde (`oyunradar:studyo`) saklanır; ilk açılışta 2 örnek proje gelir.
- Küçük resim dosya olarak yüklenirse 256×256 karaya kırpılıp küçültülür (WebP), ya da bir https adresi verilebilir.
- Place ya da Universe ID girilmişse canlı modda oyuncu, ziyaret ve beğeni sayıları Roblox'tan güncellenir;
  elle girilen sayılar yedek olarak kalır.

## Geçmiş veri hakkında

Roblox ve Steam'in herkese açık API'leri geçmiş oyuncu verisi sunmaz. Grafikler, mevcut oyuncu sayısına sabitlenmiş ve
platformun günlük döngüsünü modelleyen bir eğri kullanır. Canlı modda her başarılı çekim gerçek ölçüm olarak saklanır ve
grafikte modelin üzerine yazılır.

## Örnek veriler

- `src/data/robloxGames.ts`: 12 popüler Roblox oyunu
- `src/data/steamGames.ts`: 12 popüler Steam oyunu (App ID'ler gerçek)
- `src/data/hiddenGems.ts`: 10 Roblox cevheri (Place ID'ler gerçek oyunlara gider)
- `src/data/studioSamples.ts`: 2 örnek geliştirici projesi

Tüm oyuncu, ziyaret ve inceleme sayıları gerçekçi büyüklüklerde örnek değerlerdir.

## Yeni platform eklemek

1. `src/types/game.ts` → `PlatformId`'ye platformu ekle.
2. `GameProvider` arayüzünü (`getGames`, `search`) uygulayan sağlayıcıyı `src/services/multiPlatformApi.ts` içine yaz
   ve `providers` kaydına ekle.
3. `src/lib/platform.ts` → renkleri ve metrik etiketlerini tanımla; proxy'ye yeni yolları ekle.

## Klasör yapısı

```
src/
  types/game.ts               Ortak tipler: Game, HiddenGem, StudioGame, GameProvider
  data/                       Örnek veriler + sentetik geçmiş üretici (history.ts)
  services/multiPlatformApi.ts Roblox & Steam sağlayıcıları, proxy algılama, yükleyiciler, hesaplamalar
  hooks/                      useDashboard, useStudio (CRUD), useGameSearch
  lib/                        format, platform (renk/etiket), storage (localStorage)
  components/
    ui/                       SpotlightCard, AnimatedNumber, LiveDot, Skeleton, GameCover, PlatformBadge, Modal
    OverviewBento, Watchlist, GameCard, HiddenGems, StudioShowcase, StudioGameModal,
    DetailModal, TrendChart, SearchBar, AddGameModal, Sparkline
server/proxy.mjs              Üretim sunucusu + API proxy
```
