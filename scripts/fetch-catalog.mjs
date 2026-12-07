#!/usr/bin/env node
/**
 * OyunRadar katalog indirici
 * --------------------------
 * Roblox ve Steam'den gerçek oyun verilerini indirip public/data/ altına JSON olarak yazar.
 * Ek paket gerektirmez (Node 18+).
 *
 * Kullanım:
 *   node scripts/fetch-catalog.mjs                 # iki platform, platform başına en az 5000 oyun
 *   node scripts/fetch-catalog.mjs --steam         # yalnızca Steam
 *   node scripts/fetch-catalog.mjs --roblox        # yalnızca Roblox
 *   node scripts/fetch-catalog.mjs --target=8000   # hedef oyun sayısı
 *   node scripts/fetch-catalog.mjs --no-ccu        # Steam anlık oyuncu sorgusunu atla (SteamSpy değeri kullanılır)
 *
 * Kaynaklar:
 *   Roblox: apis.roblox.com explore-api ve search-api (oyun keşfi), games.roblox.com (ayrıntı, oy),
 *           thumbnails.roblox.com (ikon)
 *   Steam:  steamspy.com (popüler oyun listesi, tür, inceleme), api.steampowered.com (anlık oyuncu)
 *
 * Ara sonuçlar scripts/.cache/ içinde tutulur; yarıda kalırsa yeniden çalıştırınca kaldığı yerden devam eder.
 * SteamSpy "all" isteklerine dakikada 1 izin verir; Steam bölümü bu yüzden ~6-8 dakika sürer.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OUT_DIR = `${ROOT}public/data/`
const CACHE_DIR = `${ROOT}scripts/.cache/`

const args = new Set(process.argv.slice(2))
const opt = (name, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.split('=')[1] : def
}
const TARGET = Math.max(100, Number(opt('target', 5000)))
const ONLY_STEAM = args.has('--steam') && !args.has('--roblox')
const ONLY_ROBLOX = args.has('--roblox') && !args.has('--steam')
const WITH_CCU = !args.has('--no-ccu')
/** Süre bütçeleri (dakika): GitHub Actions'ın iş süresi sınırına takılmamak için */
const ROBLOX_MINUTES = Number(opt('roblox-minutes', 45))
const STEAM_CCU_MINUTES = Number(opt('ccu-minutes', 15))
const deadline = (min) => Date.now() + min * 60_000

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...m) => console.log(new Date().toISOString().slice(11, 19), ...m)

/** JSON GET; 429 ve 5xx'te bekleyip yeniden dener */
async function getJson(url, { tries = 5, timeout = 30000 } = {}) {
  let lastErr
  for (let i = 0; i < tries; i++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeout)
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json', 'user-agent': 'OyunRadar-catalog/1.0' } })
      if (res.status === 429 || res.status >= 500) {
        const wait = Number(res.headers.get('retry-after')) * 1000 || 2000 * 2 ** i
        lastErr = new Error(`${res.status} ${url}`)
        await sleep(Math.min(wait, 65000))
        continue
      }
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      const text = await res.text()
      try {
        return JSON.parse(text)
      } catch {
        // Sunucu bazen JSON yerine hata metni döndürüyor ("Connection failed" vb.): yeniden dene
        throw new Error(`JSON değil: ${text.slice(0, 60).replace(/\s+/g, ' ')} (${url})`)
      }
    } catch (e) {
      lastErr = e
      if (/^4\d\d /.test(String(e.message))) throw e
      await sleep(1000 * 2 ** i)
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastErr
}

async function readCache(name, fallback) {
  try {
    return JSON.parse(await readFile(CACHE_DIR + name, 'utf8'))
  } catch {
    return fallback
  }
}
async function writeCache(name, data) {
  await mkdir(CACHE_DIR, { recursive: true })
  await writeFile(CACHE_DIR + name, JSON.stringify(data))
}

/** Sınırlı eşzamanlılıkla iş havuzu */
async function pool(items, size, fn) {
  const out = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i], i)
      }
    }),
  )
  return out
}

const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n))
const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s || '')

/* ====================================================================== */
/*  ROBLOX                                                                */
/* ====================================================================== */

const ROBLOX_KEYWORDS = [
  'simulator', 'tycoon', 'obby', 'horror', 'anime', 'tower defense', 'roleplay', 'survival', 'racing', 'fps',
  'sword', 'pet', 'farm', 'fishing', 'escape', 'parkour', 'story', 'zombie', 'war', 'battle', 'clicker', 'idle',
  'incremental', 'mining', 'build', 'car', 'airport', 'hospital', 'school', 'prison', 'pirate', 'ninja', 'dragon',
  'magic', 'space', 'city', 'army', 'boss', 'dungeon', 'rpg', 'hide and seek', 'murder', 'tag', 'fashion', 'dance',
  'music', 'cooking', 'restaurant', 'pizza', 'cafe', 'hotel', 'mall', 'island', 'ocean', 'shark', 'dino', 'cat',
  'dog', 'horse', 'fruit', 'garden', 'sandbox', 'physics', 'ragdoll', 'fighting', 'boxing', 'football', 'soccer',
  'basketball', 'skate', 'bike', 'train', 'plane', 'boat', 'heist', 'police', 'fire', 'doctor', 'spy', 'stealth',
  'puzzle', 'quiz', 'party', 'minigames', 'difficulty chart', 'jump', 'climb', 'run', 'speed', 'tower', 'defense',
  'strategy', 'kingdom', 'medieval', 'samurai', 'western', 'alien', 'robot', 'mech', 'superhero', 'demon', 'ghost',
  'haunted', 'backrooms', 'scp', 'mimic', 'rails', 'tsunami', 'disaster', 'flood', 'cart ride', 'elevator',
  'factory', 'lumber', 'bee', 'aquarium', 'zoo', 'life', 'family', 'baby', 'high school', 'work', 'job', 'royale',
  'battle royale', 'shooter', 'sniper', 'tank', 'ship', 'camping', 'forest', 'night', 'adventure', 'legends',
  'arena', 'duel', 'wars', 'craft', 'block', 'world', 'quest', 'hero', 'monster', 'beast', 'hunt', 'hunter',
  'mystery', 'detective', 'game show', 'trivia', 'draw', 'art', 'paint', 'photo', 'hangout', 'chill', 'vibe',
  'gym', 'lifting', 'strongman', 'race clicker', 'merge', 'evolution', 'blade', 'gun', 'combat', 'pvp',
]

async function robloxCandidates(target, until) {
  const found = new Map(await readCache('roblox-candidates.json', []))
  const add = (games) => {
    for (const g of games ?? []) {
      const id = g.universeId ?? g.universe_id
      if (typeof id === 'number' && id > 0 && !found.has(id)) found.set(id, { placeId: g.rootPlaceId ?? g.placeId ?? 0, name: g.name ?? '' })
    }
  }
  const goal = Math.ceil(target * 1.6)
  if (found.size >= goal) {
    log(`Roblox: önbellekte ${found.size} aday var, keşif atlandı`)
    return found
  }

  // 1) Keşfet (explore) sıralamaları
  const session = randomUUID()
  try {
    let sortsToken = ''
    for (let round = 0; round < 6; round++) {
      const res = await getJson(
        `https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=${session}&device=computer&country=all${sortsToken ? `&sortsPageToken=${encodeURIComponent(sortsToken)}` : ''}`,
      )
      for (const sort of res.sorts ?? []) {
        if (!Array.isArray(sort.games)) continue
        add(sort.games)
        let token = sort.nextPageToken
        for (let page = 0; token && page < 25 && found.size < goal; page++) {
          const c = await getJson(
            `https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId=${session}&sortId=${encodeURIComponent(sort.sortId)}&pageToken=${encodeURIComponent(token)}&device=computer&country=all`,
          ).catch(() => null)
          if (!c) break
          add(c.games)
          token = c.nextPageToken
          await sleep(250)
        }
        log(`Roblox keşfet "${sort.sortDisplayName ?? sort.sortId}": toplam ${found.size} aday`)
      }
      sortsToken = res.nextSortsPageToken
      if (!sortsToken) break
    }
  } catch (e) {
    log(`Roblox keşfet API'si kullanılamadı (${e.message}); aramaya geçiliyor`)
  }
  await writeCache('roblox-candidates.json', [...found])

  // 2) Anahtar kelime aramaları
  for (const kw of ROBLOX_KEYWORDS) {
    if (found.size >= goal) break
    if (Date.now() > until) {
      log('Roblox: arama için ayrılan süre doldu')
      break
    }
    let token = ''
    for (let page = 0; page < 2; page++) {
      const res = await getJson(
        `https://apis.roblox.com/search-api/omni-search?searchQuery=${encodeURIComponent(kw)}&sessionId=${session}&pageType=all${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`,
        { tries: 2, timeout: 15000 },
      ).catch(() => null)
      if (!res) break
      for (const group of res.searchResults ?? []) {
        if (String(group.contentGroupType ?? '').toLowerCase() === 'game') add(group.contents)
      }
      token = res.nextPageToken
      await sleep(350)
      if (!token) break
    }
    log(`Roblox arama "${kw}": toplam ${found.size} aday`)
    await writeCache('roblox-candidates.json', [...found])
  }
  return found
}

const RBX_GENRES = [
  [/horror/i, 'Korku'],
  [/surviv/i, 'Hayatta Kalma'],
  [/shoot/i, 'Nişancı'],
  [/obby|platform/i, 'Parkur'],
  [/roleplay|avatar|town|life/i, 'Rol Yapma'],
  [/simulat|tycoon/i, 'Simülasyon'],
  [/rpg|adventure/i, 'Macera'],
  [/fight|battle|action/i, 'Aksiyon'],
  [/sport|racing/i, 'Spor ve Yarış'],
  [/strategy/i, 'Strateji'],
  [/puzzle/i, 'Bulmaca'],
  [/party|casual/i, 'Parti'],
  [/social|entertain|shopping/i, 'Sosyal'],
]
const robloxGenre = (...labels) => {
  const t = labels.filter(Boolean).join(' ')
  for (const [re, g] of RBX_GENRES) if (re.test(t)) return g
  return 'Diğer'
}

/** Ayrıntı, oy ve ikonları 50'lik gruplar halinde indirir; zaten olanları atlar */
async function robloxDetails(ids, store) {
  const todo = ids.filter((id) => !store.details.has(id))
  const parts = chunk(todo, 50)
  await pool(parts, 3, async (part, i) => {
    const q = part.join(',')
    const [g, v, t] = await Promise.all([
      getJson(`https://games.roblox.com/v1/games?universeIds=${q}`).catch(() => ({ data: [] })),
      getJson(`https://games.roblox.com/v1/games/votes?universeIds=${q}`).catch(() => ({ data: [] })),
      getJson(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${q}&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false`).catch(() => ({ data: [] })),
    ])
    for (const x of g.data ?? []) store.details.set(x.id, x)
    for (const x of v.data ?? []) store.votes.set(x.id, x)
    for (const x of t.data ?? []) if (x.imageUrl) store.icons.set(x.targetId, x.imageUrl)
    if (i % 10 === 0) log(`Roblox ayrıntı: ${Math.min((i + 1) * 50, todo.length)}/${todo.length}`)
    await sleep(200)
  })
}

/** Bir yapımcının (grup ya da kullanıcı) herkese açık oyunları */
async function creatorGames(creator) {
  const base = creator.type === 'Group' ? `https://games.roblox.com/v2/groups/${creator.id}` : `https://games.roblox.com/v2/users/${creator.id}`
  const urls = [`${base}/games?accessFilter=Public&limit=50&sortOrder=Desc`]
  if (creator.type === 'Group') urls.push(`${base}/gamesV2?accessFilter=1&limit=50&sortOrder=Desc`)
  for (const url of urls) {
    const res = await getJson(url, { tries: 2, timeout: 15000 }).catch(() => null)
    if (res?.data) return res.data
  }
  return []
}

async function fetchRoblox(target) {
  log(`Roblox: en az ${target} oyun hedefleniyor (en fazla ${ROBLOX_MINUTES} dk)`)
  const until = deadline(ROBLOX_MINUTES)
  // Süreyi bölüştür: keşif + arama en fazla %35, kalan yapımcı genişletmesine
  const candidates = await robloxCandidates(target, Date.now() + ROBLOX_MINUTES * 0.35 * 60_000)
  const store = { details: new Map(), votes: new Map(), icons: new Map() }
  log(`Roblox: ${candidates.size} aday için ayrıntılar indiriliyor`)
  await robloxDetails([...candidates.keys()], store)

  // Yapımcı genişletmesi: bulunan oyunların stüdyolarının diğer oyunları
  const expanded = new Set(await readCache('roblox-creators.json', []))
  const good = () => [...store.details.values()].filter((d) => (d.visits ?? 0) >= 1000).length
  for (let round = 0; round < 4 && good() < target * 1.1 && Date.now() < until; round++) {
    const creators = new Map()
    for (const d of store.details.values()) {
      const c = d.creator
      if (!c?.id || !c.type) continue
      const key = `${c.type}:${c.id}`
      if (!expanded.has(key)) creators.set(key, c)
    }
    if (!creators.size) break
    log(`Roblox genişletme ${round + 1}: ${creators.size} yapımcının oyunları taranıyor (şu an ${good()} nitelikli oyun)`)
    const before = candidates.size
    let done = 0
    await pool([...creators], 6, async ([key, c]) => {
      if (Date.now() > until) return
      for (const g of await creatorGames(c)) {
        const id = g.id
        if (typeof id === 'number' && !candidates.has(id) && (g.placeVisits ?? 1000) >= 1000) candidates.set(id, { placeId: g.rootPlace?.id ?? 0, name: g.name ?? '' })
      }
      expanded.add(key)
      if (++done % 250 === 0) log(`Roblox genişletme: ${done}/${creators.size} yapımcı · ${candidates.size} aday`)
    })
    await writeCache('roblox-candidates.json', [...candidates])
    await writeCache('roblox-creators.json', [...expanded])
    log(`Roblox genişletme ${round + 1}: ${candidates.size - before} yeni aday`)
    if (candidates.size === before) break
    await robloxDetails([...candidates.keys()], store)
  }

  const { details, votes, icons } = store
  const ids = [...candidates.keys()]
  const games = []
  for (const id of ids) {
    const d = details.get(id)
    if (!d || !d.name) continue
    const v = votes.get(id)
    games.push({
      id: `roblox:${id}`,
      placeId: d.rootPlaceId,
      name: d.name,
      creator: d.creator?.name ?? '',
      verified: Boolean(d.creator?.hasVerifiedBadge),
      genre: robloxGenre(d.genre_l1, d.genre_l2, d.genre),
      playing: d.playing ?? 0,
      reach: d.visits ?? 0,
      favorites: d.favoritedCount ?? 0,
      upVotes: v?.upVotes ?? 0,
      downVotes: v?.downVotes ?? 0,
      maxPlayers: d.maxPlayers ?? 0,
      created: d.created,
      updated: d.updated,
      iconUrl: icons.get(id),
      description: clip(d.description, 220),
    })
  }
  // Çok az ziyaret alan deneme oyunlarını ele; hedefin altına düşmeden
  games.sort((a, b) => b.playing - a.playing || b.reach - a.reach)
  const quality = games.filter((g) => g.reach >= 1000)
  const final = quality.length >= target ? quality : games
  log(`Roblox: ${final.length} oyun hazır (${games.length} ayrıntılı aday)`)
  if (final.length < target) log(`UYARI: Roblox hedefin altında kaldı (${final.length}/${target}). ROBLOX_KEYWORDS listesini genişletip yeniden çalıştırabilirsin.`)
  return final
}

/* ====================================================================== */
/*  STEAM                                                                 */
/* ====================================================================== */

/** SteamSpy türü → Türkçe; daha belirgin türler önce */
const STEAM_GENRES = [
  ['RPG', 'Rol Yapma'],
  ['Strategy', 'Strateji'],
  ['Simulation', 'Simülasyon'],
  ['Racing', 'Yarış'],
  ['Sports', 'Spor'],
  ['Adventure', 'Macera'],
  ['Action', 'Aksiyon'],
  ['Massively Multiplayer', 'Çok Oyunculu'],
  ['Casual', 'Gündelik'],
  ['Indie', 'Bağımsız'],
]

async function fetchSteam(target) {
  log(`Steam: en az ${target} oyun hedefleniyor`)
  const pages = await readCache('steamspy-pages.json', [])
  const apps = new Map(pages.flatMap((p) => Object.entries(p)))
  let failures = 0
  for (let page = pages.length; apps.size < target * 1.15 && page < 30 && failures < 3; page++) {
    if (page > 0) {
      log('Steam: SteamSpy hız sınırı için 61 sn bekleniyor…')
      await sleep(61000)
    }
    const res = await getJson(`https://steamspy.com/api.php?request=all&page=${page}`, { tries: 4, timeout: 120000 }).catch((e) => {
      log(`Steam: SteamSpy sayfa ${page} alınamadı (${e.message})`)
      return null
    })
    if (!res) {
      failures++
      pages.push({}) // sayfa numarasını koru
      continue
    }
    failures = 0
    const n = Object.keys(res).length
    if (!n) break
    pages.push(res)
    for (const [k, v] of Object.entries(res)) apps.set(k, v)
    await writeCache('steamspy-pages.json', pages)
    log(`Steam: SteamSpy sayfa ${page} → toplam ${apps.size} oyun`)
  }

  const genreOf = new Map(await readCache('steamspy-genres.json', []))
  if (!genreOf.size) {
    for (const [en, tr] of [...STEAM_GENRES].reverse()) {
      try {
        const res = await getJson(`https://steamspy.com/api.php?request=genre&genre=${encodeURIComponent(en)}`, { timeout: 180000 })
        for (const id of Object.keys(res)) genreOf.set(id, tr) // ters sırada yazıldığı için en belirgin tür kazanır
        log(`Steam: tür "${en}" eşlendi`)
      } catch (e) {
        log(`Steam: tür "${en}" alınamadı (${e.message})`)
      }
      await sleep(1500)
    }
    await writeCache('steamspy-genres.json', [...genreOf])
  }

  // SteamSpy yetmezse Steam mağaza aramasıyla (en çok incelenen oyunlar) tamamla
  if (apps.size < target * 1.05) {
    log(`Steam: SteamSpy ${apps.size} oyun verdi; mağaza aramasıyla tamamlanıyor`)
    for (const a of await steamStoreSearch(Math.ceil(target * 1.1), apps)) apps.set(String(a.appid), a)
    log(`Steam: mağaza aramasıyla toplam ${apps.size} oyun`)
  }

  const list = [...apps.values()].filter((a) => a && a.appid && a.name)
  let ccu = new Map()
  if (WITH_CCU) {
    log(`Steam: ${list.length} oyunun anlık oyuncu sayısı sorgulanıyor (en fazla ${STEAM_CCU_MINUTES} dk)`)
    const until = deadline(STEAM_CCU_MINUTES)
    const res = await pool(list, 8, async (a, i) => {
      if (Date.now() > until) return [a.appid, undefined]
      const r = await getJson(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${a.appid}`, { tries: 2, timeout: 15000 }).catch(() => null)
      if (i % 500 === 0) log(`Steam anlık oyuncu: ${i}/${list.length}`)
      return [a.appid, r?.response?.player_count]
    })
    ccu = new Map(res.filter(([, v]) => typeof v === 'number'))
  }

  const games = list.map((a) => {
    const cents = Number(a.price)
    return {
      id: `steam:${a.appid}`,
      name: a.name,
      creator: a.developer || a.publisher || '',
      genre: genreOf.get(String(a.appid)) ?? 'Diğer',
      playing: ccu.get(a.appid) ?? (Number(a.ccu) || 0),
      reach: (Number(a.positive) || 0) + (Number(a.negative) || 0),
      upVotes: Number(a.positive) || 0,
      downVotes: Number(a.negative) || 0,
      owners: a.owners,
      price: cents > 0 ? `$${(cents / 100).toFixed(2).replace('.', ',')}` : 'Ücretsiz',
      iconUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${a.appid}/header.jpg`,
    }
  })
  games.sort((a, b) => b.playing - a.playing || b.reach - a.reach)
  log(`Steam: ${games.length} oyun hazır`)
  if (games.length < target) log(`UYARI: Steam hedefin altında kaldı (${games.length}/${target}).`)
  return games
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, '').trim()

/** Steam mağaza araması (oyunlar, en çok incelenen önce); SteamSpy biçiminde kayıt döndürür */
async function steamStoreSearch(goal, known) {
  const out = []
  for (let start = 0; known.size + out.length < goal && start < 15000; start += 100) {
    const res = await getJson(
      `https://store.steampowered.com/search/results/?query=&start=${start}&count=100&sort_by=Reviews_DESC&category1=998&infinite=1&cc=us&l=english`,
      { tries: 3 },
    ).catch((e) => {
      log(`Steam mağaza araması ${start}: ${e.message}`)
      return null
    })
    const html = res?.results_html
    if (!html) break
    const rows = html.split(/<a\s/).slice(1)
    for (const row of rows) {
      const id = Number(row.match(/data-ds-appid="(\d+)"/)?.[1])
      const name = row.match(/<span class="title">([\s\S]*?)<\/span>/)?.[1]
      if (!id || !name || known.has(String(id))) continue
      const tip = decode(row.match(/data-tooltip-html="([^"]*)"/)?.[1] ?? '')
      const m = tip.match(/(\d+)% of the ([\d,]+) user reviews/)
      const total = m ? Number(m[2].replace(/,/g, '')) : 0
      const positive = m ? Math.round((total * Number(m[1])) / 100) : 0
      const priceRaw = row.match(/discount_final_price[^>]*>([^<]*)</)?.[1]?.trim() ?? ''
      const cents = /free/i.test(priceRaw) || !priceRaw ? 0 : Math.round(Number(priceRaw.replace(/[^\d.]/g, '')) * 100) || 0
      out.push({ appid: id, name: decode(name), developer: '', positive, negative: total - positive, price: String(cents), ccu: 0 })
    }
    if (start % 1000 === 0) log(`Steam mağaza araması: ${start + 100} satır tarandı, ${out.length} yeni oyun`)
    await sleep(800)
  }
  return out
}

/* ====================================================================== */

async function writeJsonLines(file, rows) {
  // Her kayıt ayrı satırda: dosya hem okunur hem de git farkları küçük kalır
  await writeFile(file, `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`)
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const meta = await readCache('../../public/data/catalog-meta.json', {})
  const started = Date.now()

  let failed = 0
  // Bir platform hata verirse diğerinin sonucu kaybolmasın
  if (!ONLY_STEAM) {
    try {
      const roblox = await fetchRoblox(TARGET)
      if (roblox.length) {
        await writeJsonLines(`${OUT_DIR}roblox-catalog.json`, roblox)
        meta.roblox = { count: roblox.length, generatedAt: new Date().toISOString() }
      }
    } catch (e) {
      failed++
      console.error('Roblox katalogu indirilemedi:', e)
    }
  }
  if (!ONLY_ROBLOX) {
    try {
      const steam = await fetchSteam(TARGET)
      if (steam.length) {
        await writeJsonLines(`${OUT_DIR}steam-catalog.json`, steam)
        meta.steam = { count: steam.length, generatedAt: new Date().toISOString(), ccu: WITH_CCU ? 'anlık' : 'dünkü zirve (SteamSpy)' }
      }
    } catch (e) {
      failed++
      console.error('Steam katalogu indirilemedi:', e)
    }
  }
  if (failed === 2 || (failed && (ONLY_STEAM || ONLY_ROBLOX))) process.exitCode = 1
  await writeFile(`${OUT_DIR}catalog-meta.json`, `${JSON.stringify(meta, null, 2)}\n`)
  log(`Bitti: ${Math.round((Date.now() - started) / 1000)} sn · Roblox ${meta.roblox?.count ?? 0} · Steam ${meta.steam?.count ?? 0}`)
}

main().catch((e) => {
  console.error('Katalog indirilemedi:', e)
  process.exit(1)
})
