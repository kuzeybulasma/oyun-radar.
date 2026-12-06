// Üretim sunucusu: derlenmiş siteyi (dist/) sunar, /api/* isteklerini Roblox ve Steam'e iletir.
// Bağımlılık gerektirmez. Çalıştırma: npm run build && npm start
// Ortam değişkenleri: PORT (varsayılan 8080), STEAM_API_KEY (isteğe bağlı; tarayıcıya gönderilmez)
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT ?? 8080)
const STEAM_API_KEY = process.env.STEAM_API_KEY ?? ''
const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const ROUTES = {
  'roblox/games': 'games.roblox.com',
  'roblox/thumbnails': 'thumbnails.roblox.com',
  'roblox/apis': 'apis.roblox.com',
  'steam/api': 'api.steampowered.com',
  'steam/store': 'store.steampowered.com',
}
const CACHE_SECONDS = 30
const cache = new Map()

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(body))
}

async function proxy(req, res, route, rest) {
  const host = ROUTES[route]
  if (!host || req.method !== 'GET') return json(res, 404, { error: 'bulunamadı' })
  let url = `https://${host}${rest}`
  if (host === 'api.steampowered.com' && STEAM_API_KEY) url += `${rest.includes('?') ? '&' : '?'}key=${encodeURIComponent(STEAM_API_KEY)}`

  const hit = cache.get(url)
  if (hit && hit.until > Date.now()) {
    res.writeHead(hit.status, { 'content-type': hit.type, 'x-cache': 'HIT' }).end(hit.body)
    return
  }
  try {
    const upstream = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'OyunRadar/2.0' } })
    const body = Buffer.from(await upstream.arrayBuffer())
    const type = upstream.headers.get('content-type') ?? 'application/json'
    if (upstream.ok) cache.set(url, { status: upstream.status, type, body, until: Date.now() + CACHE_SECONDS * 1000 })
    if (cache.size > 2000) cache.delete(cache.keys().next().value)
    res.writeHead(upstream.status, { 'content-type': type, 'cache-control': `public, max-age=${CACHE_SECONDS}` }).end(body)
  } catch {
    json(res, 502, { error: 'Kaynak API’ye ulaşılamadı' })
  }
}

async function serveStatic(res, pathname) {
  const target = normalize(join(DIST, decodeURIComponent(pathname)))
  if (!target.startsWith(DIST.endsWith(sep) ? DIST : DIST + sep) && target + sep !== DIST) return json(res, 403, { error: 'yasak' })
  let file = target
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
  } catch {
    file = join(DIST, 'index.html')
  }
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end('Bulunamadı')
  }
}

createServer((req, res) => {
  const { pathname, search } = new URL(req.url ?? '/', 'http://localhost')
  if (pathname === '/api/health') return json(res, 200, { ok: true, platforms: ['roblox', 'steam'], steamKey: Boolean(STEAM_API_KEY) })
  const m = /^\/api\/(roblox\/(?:games|thumbnails|apis)|steam\/(?:api|store))(\/.*)$/.exec(pathname)
  if (m) return void proxy(req, res, m[1], m[2] + search)
  return void serveStatic(res, pathname)
}).listen(PORT, () => {
  console.log(`OyunRadar http://localhost:${PORT} adresinde çalışıyor`)
})
